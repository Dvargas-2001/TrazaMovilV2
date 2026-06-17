import { Injectable, signal, computed } from '@angular/core';
import { Geolocation, Position } from '@capacitor/geolocation';
import { Network } from '@capacitor/network';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { StorageService } from './storage.service';
import { ApiService } from './api.service';
import { Posicion, Hito, Recorrido, TramaGPS, TramaHito } from '../models/models';

const INTERVALO_GPS_MS = 5000;
const DISTANCIA_HITO_M = 1000;
const LIMITE_HORAS = 24;

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

@Injectable({ providedIn: 'root' })
export class TrackingService {

  // Signals reactivos
  recorrido = signal<Recorrido | null>(null);
  latitudActual = signal<number>(0);
  longitudActual = signal<number>(0);
  distanciaAcumulada = signal<number>(0);
  online = signal<boolean>(true);
  hitoModalVisible = signal<boolean>(false);

  estaActivo = computed(() => this.recorrido()?.estado === 'ACTIVO');

  private intervalId: ReturnType<typeof setInterval> | null = null;
  private ultimaPosicion: { lat: number; lon: number } | null = null;
  private distanciaDesdeUltimoHito = 0;

  constructor(
    private storage: StorageService,
    private api: ApiService
  ) {
    this.iniciarMonitoreoRed();
    this.restaurarRecorridoActivo();
  }

  private async iniciarMonitoreoRed() {
    const status = await Network.getStatus();
    this.online.set(status.connected);

    Network.addListener('networkStatusChange', async (status) => {
      const estabaOffline = !this.online();
      this.online.set(status.connected);
      if (status.connected && estabaOffline) {
        await this.sincronizarPendientes();
      }
    });
  }

  private async restaurarRecorridoActivo() {
    const recorrido = await this.storage.obtenerRecorrido();
    if (recorrido && recorrido.estado === 'ACTIVO') {
      this.recorrido.set(recorrido);
      this.distanciaAcumulada.set(recorrido.distancia_total);
      this.iniciarIntervalGPS();
    }
  }

  async iniciarRecorrido(recorrido: Recorrido): Promise<void> {
    this.recorrido.set(recorrido);
    this.distanciaAcumulada.set(0);
    this.distanciaDesdeUltimoHito = 0;
    this.ultimaPosicion = null;
    await this.storage.guardarRecorrido(recorrido);
    this.iniciarIntervalGPS();
  }

  async detenerRecorrido(): Promise<void> {
    this.pararIntervalGPS();
    const r = this.recorrido();
    if (r) {
      const actualizado: Recorrido = { ...r, estado: 'DETENIDO', hora_fin: Date.now() };
      this.recorrido.set(actualizado);
      await this.storage.limpiarRecorrido();
    }
  }

  private iniciarIntervalGPS() {
    this.pararIntervalGPS();
    this.intervalId = setInterval(() => this.capturarPosicion(), INTERVALO_GPS_MS);
    this.capturarPosicion();
  }

  private pararIntervalGPS() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private async capturarPosicion() {
    const r = this.recorrido();
    if (!r || r.estado !== 'ACTIVO') return;

    // Verificar límite 24 horas
    const horasTranscurridas = (Date.now() - r.hora_inicio) / 3600000;
    if (horasTranscurridas >= LIMITE_HORAS) {
      const suspendido: Recorrido = { ...r, estado: 'SUSPENDIDO' };
      this.recorrido.set(suspendido);
      this.pararIntervalGPS();
      await this.storage.guardarRecorrido(suspendido);
      return;
    }

    try {
      let pos: Position;
      try {
        pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 4000 });
      } catch {
        // En web/desarrollo, usar coordenadas simuladas
        const base = { lat: 4.7110 + (Math.random() - 0.5) * 0.01, lon: -74.0721 + (Math.random() - 0.5) * 0.01 };
        pos = { coords: { latitude: base.lat, longitude: base.lon, accuracy: 10, altitude: null, altitudeAccuracy: null, heading: null, speed: null }, timestamp: Date.now() };
      }

      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;

      this.latitudActual.set(lat);
      this.longitudActual.set(lon);

      // Calcular distancia
      if (this.ultimaPosicion) {
        const delta = haversine(this.ultimaPosicion.lat, this.ultimaPosicion.lon, lat, lon);
        if (delta < 500) { // filtrar saltos GPS
          this.distanciaAcumulada.update(d => d + delta);
          this.distanciaDesdeUltimoHito += delta;

          // Actualizar recorrido en storage
          const rActualizado: Recorrido = { ...r, distancia_total: this.distanciaAcumulada() };
          this.recorrido.set(rActualizado);
          await this.storage.guardarRecorrido(rActualizado);

          // Verificar hito
          if (this.distanciaDesdeUltimoHito >= DISTANCIA_HITO_M) {
            this.distanciaDesdeUltimoHito = 0;
            this.hitoModalVisible.set(true);
          }
        }
      }
      this.ultimaPosicion = { lat, lon };

      // Enviar trama
      const trama: TramaGPS = {
        id_proyecto: this.storage.ID_PROYECTO,
        id_recorrido: r.id,
        latitud: lat,
        longitud: lon,
        timestamp: Date.now(),
        vehiculo: r.vehiculo,
        ruta: r.ruta
      };

      const posicion: Posicion = { ...trama, sincronizado: false };

      if (this.online()) {
        const ok = await this.api.enviarPosicion(trama);
        if (!ok) await this.storage.guardarPosicionOffline({ ...posicion });
      } else {
        await this.storage.guardarPosicionOffline({ ...posicion });
      }

    } catch (e) {
      console.error('Error GPS:', e);
    }
  }

  async registrarHitoConFoto(tomarFoto: boolean): Promise<void> {
    this.hitoModalVisible.set(false);
    const r = this.recorrido();
    if (!r) return;

    let fotoBase64: string | null = null;

    if (tomarFoto) {
      try {
        const foto = await Camera.getPhoto({
          resultType: CameraResultType.Base64,
          source: CameraSource.Camera,
          quality: 70
        });
        fotoBase64 = foto.base64String ?? null;
      } catch {
        fotoBase64 = null;
      }
    }

    const hito: Hito = {
      distancia_acumulada: this.distanciaAcumulada(),
      timestamp: Date.now(),
      latitud: this.latitudActual(),
      longitud: this.longitudActual(),
      foto_evidencia: fotoBase64,
      id_proyecto: this.storage.ID_PROYECTO,
      id_recorrido: r.id,
      sincronizado: false
    };

    const trama: TramaHito = {
      id_proyecto: hito.id_proyecto,
      id_recorrido: r.id,
      distancia_acumulada: hito.distancia_acumulada,
      timestamp: hito.timestamp,
      latitud: hito.latitud,
      longitud: hito.longitud,
      foto_evidencia: hito.foto_evidencia
    };

    if (this.online()) {
      const ok = await this.api.enviarHito(trama);
      if (!ok) await this.storage.guardarHitoOffline(hito);
    } else {
      await this.storage.guardarHitoOffline(hito);
    }
  }

  private async sincronizarPendientes(): Promise<void> {
    const posiciones = await this.storage.obtenerPosicionesOffline();
    const hitos = await this.storage.obtenerHitosOffline();

    if (posiciones.length > 0) {
      const tramas: TramaGPS[] = posiciones.map(p => ({
        id_proyecto: p.id_proyecto,
        id_recorrido: p.id_recorrido ?? '',
        latitud: p.latitud,
        longitud: p.longitud,
        timestamp: p.timestamp,
        vehiculo: this.recorrido()?.vehiculo ?? '',
        ruta: this.recorrido()?.ruta ?? ''
      }));
      const ok = await this.api.enviarPosicionesBatch(tramas);
      if (ok) await this.storage.limpiarPosicionesOffline();
    }

    if (hitos.length > 0) {
      const tramas: TramaHito[] = hitos.map(h => ({
        id_proyecto: h.id_proyecto,
        id_recorrido: h.id_recorrido ?? '',
        distancia_acumulada: h.distancia_acumulada,
        timestamp: h.timestamp,
        latitud: h.latitud,
        longitud: h.longitud,
        foto_evidencia: h.foto_evidencia
      }));
      const ok = await this.api.enviarHitosBatch(tramas);
      if (ok) await this.storage.limpiarHitosOffline();
    }
  }
}
