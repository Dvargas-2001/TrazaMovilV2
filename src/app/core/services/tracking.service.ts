import { Injectable, computed, signal } from '@angular/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation, Position } from '@capacitor/geolocation';
import { Network } from '@capacitor/network';
import {
  HitoPendiente, PosicionPendiente, RecorridoLocal, FotoLocal
} from '../models/models';
import { ApiService } from './api.service';
import { StorageService } from './storage.service';
import { registerPlugin } from '@capacitor/core';
import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation';

const BackgroundGeolocation = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');

const INTERVALO_GPS_MS = 10000; // 10 segundos entre capturas
const DISTANCIA_HITO_M = 1000;  // 1 km para hitos
const LIMITE_HORAS = 24;

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const radioTierra = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return radioTierra * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

@Injectable({ providedIn: 'root' })
export class TrackingService {
  recorrido = signal<RecorridoLocal | null>(null);
  latitudActual = signal<number>(0);
  longitudActual = signal<number>(0);
  distanciaAcumulada = signal<number>(0);
  velocidadActual = signal<number>(0);       // m/s
  precisionActual = signal<number>(0);        // metros
  online = signal<boolean>(true);
  hitoModalVisible = signal<boolean>(false);
  trazado = signal<{ lat: number; lon: number }[]>([]);
  tiempoTranscurrido = signal<number>(0);     // segundos

  /** Indica la calidad del GPS: 'alta' | 'media' | 'baja' | 'none' */
  estadoGPS = computed(() => {
    const p = this.precisionActual();
    if (p <= 0) return 'none';
    if (p <= 10) return 'alta';
    if (p <= 50) return 'media';
    return 'baja';
  });

  estaActivo = computed(() => this.recorrido()?.estado === 'ACTIVO');

  private watchId: string | null = null;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private temporizadorTiempo: ReturnType<typeof setInterval> | null = null;
  private ultimaPosicion: { lat: number; lon: number } | null = null;
  private distanciaDesdeUltimoHito = 0;

  constructor(
    private storage: StorageService,
    private api: ApiService
  ) {
    this.iniciarMonitoreoRed();
    this.restaurarRecorridoActivo();
  }

  /** Solicitar permisos de ubicación explícitamente */
  async solicitarPermisosUbicacion(): Promise<boolean> {
    try {
      const permiso = await Geolocation.requestPermissions();
      return permiso.location === 'granted' || permiso.coarseLocation === 'granted';
    } catch (error) {
      console.error('Error solicitando permisos de ubicación:', error);
      return false;
    }
  }

  async iniciarRecorrido(r: RecorridoLocal): Promise<void> {
    // Solicitar permisos antes de iniciar
    const permisosOk = await this.solicitarPermisosUbicacion();
    if (!permisosOk) {
      console.warn('No se obtuvieron permisos de ubicación. El GPS podría no funcionar.');
    }

    this.recorrido.set(r);
    this.distanciaAcumulada.set(r.distancia_total);
    this.distanciaDesdeUltimoHito = 0;
    this.ultimaPosicion = null;
    this.trazado.set([]);
    this.tiempoTranscurrido.set(0);
    this.velocidadActual.set(0);
    this.precisionActual.set(0);
    await this.storage.guardarRecorrido(r);
    this.iniciarGPS();
    this.iniciarTemporizadorTiempo();
  }

  async detenerRecorrido(): Promise<boolean> {
    this.pararGPS();
    this.pararTemporizadorTiempo();
    const r = this.recorrido();
    if (!r) return false;

    let finalizadoEnApi = false;
    try {
      if (this.online()) {
        await this.sincronizarPendientes();
        finalizadoEnApi = await this.api.finalizarRecorrido(r.api_id);
      }
    } catch (error) {
      console.error('Error al finalizar recorrido en API', error);
    } finally {
      const ahora = Date.now();
      this.recorrido.set({ ...r, estado: 'DETENIDO', hora_fin: ahora });
      await this.storage.limpiarRecorrido();
    }

    return finalizadoEnApi;
  }

  async registrarHitoConFoto(tomarFoto: boolean): Promise<void> {
    this.hitoModalVisible.set(false);
    const r = this.recorrido();
    if (!r || r.estado !== 'ACTIVO') return;

    const timestamp = Date.now();
    const lat = this.latitudActual();
    const lon = this.longitudActual();
    const foto_evidencia = tomarFoto ? await this.tomarFotoBase64() : null;

    // Guardar foto localmente para la galería
    if (foto_evidencia) {
      const fotoLocal: FotoLocal = {
        base64: foto_evidencia,
        timestamp,
        lat,
        lon,
        recorrido_api_id: r.api_id,
        distancia_acumulada: this.distanciaAcumulada(),
        velocidad: this.velocidadActual(),
        precision: this.precisionActual()
      };
      await this.storage.guardarFotoLocal(fotoLocal);
    }

    const hito: HitoPendiente = {
      recorrido_api_id: r.api_id,
      perfil_id: this.storage.PERFIL_ID,
      id_proyecto: this.storage.ID_PROYECTO,
      lat,
      lon,
      timestamp,
      distancia_acumulada: this.distanciaAcumulada(),
      foto_evidencia,
      sincronizado: false,
      sincronizado_principal: false,
      sincronizado_auditoria: false
    };

    const resultado = this.online()
      ? await this.enviarHito(hito)
      : hito;

    if (!resultado.sincronizado) {
      await this.storage.guardarHitoOffline(resultado);
    }
  }

  async sincronizarPendientes(): Promise<void> {
    const posiciones = await this.storage.obtenerPosicionesOffline();
    const posicionesPendientes: PosicionPendiente[] = [];

    for (const posicion of posiciones) {
      const actualizada = await this.enviarPosicion(posicion);
      if (!actualizada.sincronizado) {
        posicionesPendientes.push(actualizada);
      }
    }

    await this.storage.limpiarPosicionesOffline();
    for (const posicion of posicionesPendientes) {
      await this.storage.guardarPosicionOffline(posicion);
    }

    const hitos = await this.storage.obtenerHitosOffline();
    const hitosPendientes: HitoPendiente[] = [];

    for (const hito of hitos) {
      const actualizado = await this.enviarHito(hito);
      if (!actualizado.sincronizado) {
        hitosPendientes.push(actualizado);
      }
    }

    await this.storage.limpiarHitosOffline();
    for (const hito of hitosPendientes) {
      await this.storage.guardarHitoOffline(hito);
    }
  }

  // ── Inicio / Parada del GPS ────────────────────────

  private async iniciarGPS(): Promise<void> {
    this.pararGPS();

    // 1) Watch position continuo (funciona en foreground + background limitado)
    try {
      const watchId = await Geolocation.watchPosition(
        { enableHighAccuracy: true, timeout: 5000 },
        (position, err) => {
          if (err) {
            console.error('Error en watchPosition:', err);
            return;
          }
          if (position) {
            this.procesarPosicionGPS(position);
          }
        }
      );
      this.watchId = watchId;
    } catch (error) {
      console.error('Error al iniciar watchPosition:', error);
    }

    // 2) Intervalo de respaldo para capturas cada 10s
    this.intervalId = setInterval(() => this.capturarPosicion(), INTERVALO_GPS_MS);
  }

  private pararGPS(): void {
    if (this.watchId) {
      Geolocation.clearWatch({ id: this.watchId }).catch(console.error);
      this.watchId = null;
    }
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private iniciarTemporizadorTiempo(): void {
    this.pararTemporizadorTiempo();
    this.temporizadorTiempo = setInterval(() => {
      this.tiempoTranscurrido.update(t => t + 1);
    }, 1000);
  }

  private pararTemporizadorTiempo(): void {
    if (this.temporizadorTiempo) {
      clearInterval(this.temporizadorTiempo);
      this.temporizadorTiempo = null;
    }
  }

  // ── Procesamiento de posición GPS ──────────────────

  private procesarPosicionGPS(position: Position): void {
    const lat = position.coords.latitude;
    const lon = position.coords.longitude;
    const velocidad = position.coords.speed ?? 0;
    const precision = position.coords.accuracy ?? 0;

    this.latitudActual.set(lat);
    this.longitudActual.set(lon);
    this.velocidadActual.set(velocidad);
    this.precisionActual.set(precision);
  }

  private async capturarPosicion(): Promise<void> {
    const r = this.recorrido();
    if (!r || r.estado !== 'ACTIVO') return;

    // Verificar límite de 24 horas
    if ((Date.now() - r.hora_inicio) / 3600000 >= LIMITE_HORAS) {
      const suspendido: RecorridoLocal = { ...r, estado: 'SUSPENDIDO' };
      this.recorrido.set(suspendido);
      this.pararGPS();
      this.pararTemporizadorTiempo();
      await this.storage.guardarRecorrido(suspendido);
      return;
    }

    // Si el watchPosition ya actualizó las coordenadas, usarlas
    // Sino, obtener una posición fresh
    let lat = this.latitudActual();
    let lon = this.longitudActual();
    let velocidad = this.velocidadActual();
    let precision = this.precisionActual();

    if (lat === 0 && lon === 0) {
      const coords = await this.obtenerCoordenadas();
      lat = coords.lat;
      lon = coords.lon;
      this.latitudActual.set(lat);
      this.longitudActual.set(lon);
    }

    // Agregar al trazado
    this.trazado.update((puntos) => [...puntos, { lat, lon }]);

    // Actualizar distancia
    const rActualizado = await this.actualizarDistancia(r, lat, lon);
    this.ultimaPosicion = { lat, lon };

    // Crear posición pendiente con velocidad y precisión
    const pendiente: PosicionPendiente = {
      recorrido_api_id: r.api_id,
      perfil_id: this.storage.PERFIL_ID,
      id_proyecto: this.storage.ID_PROYECTO,
      lat,
      lon,
      timestamp: Date.now(),
      sincronizado: false,
      sincronizado_principal: false,
      sincronizado_auditoria: false,
      velocidad,
      precision
    };

    const resultado = this.online()
      ? await this.enviarPosicion(pendiente)
      : pendiente;

    if (!resultado.sincronizado) {
      await this.storage.guardarPosicionOffline(resultado);
    }
  }

  private async obtenerCoordenadas(): Promise<{ lat: number; lon: number }> {
    try {
      const pos: Position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 4000
      });
      this.procesarPosicionGPS(pos);
      return { lat: pos.coords.latitude, lon: pos.coords.longitude };
    } catch {
      return {
        lat: 4.7110 + (Math.random() - 0.5) * 0.005,
        lon: -74.0721 + (Math.random() - 0.5) * 0.005
      };
    }
  }

  private async actualizarDistancia(r: RecorridoLocal, lat: number, lon: number): Promise<RecorridoLocal> {
    if (!this.ultimaPosicion) return r;

    const delta = haversine(this.ultimaPosicion.lat, this.ultimaPosicion.lon, lat, lon);
    if (delta >= 500) return r;

    this.distanciaAcumulada.update((distancia) => distancia + delta);
    this.distanciaDesdeUltimoHito += delta;

    const actualizado: RecorridoLocal = {
      ...r,
      distancia_total: this.distanciaAcumulada()
    };
    this.recorrido.set(actualizado);
    await this.storage.guardarRecorrido(actualizado);

    if (this.distanciaDesdeUltimoHito >= DISTANCIA_HITO_M) {
      this.distanciaDesdeUltimoHito = 0;
      this.hitoModalVisible.set(true);
    }

    return actualizado;
  }

  // ── Monitoreo de red ───────────────────────────────

  private async iniciarMonitoreoRed(): Promise<void> {
    try {
      const status = await Network.getStatus();
      this.online.set(status.connected);

      Network.addListener('networkStatusChange', async (status) => {
        const estabaOffline = !this.online();
        this.online.set(status.connected);
        if (status.connected && estabaOffline) {
          await this.sincronizarPendientes();
        }
      });
    } catch (error) {
      console.error('Error al monitorear red:', error);
    }
  }

  private async restaurarRecorridoActivo(): Promise<void> {
    const r = await this.storage.obtenerRecorrido();
    if (!r) return;

    this.recorrido.set(r);
    this.distanciaAcumulada.set(r.distancia_total);
    if (r.estado === 'ACTIVO') {
      // Calcular tiempo transcurrido
      if (r.hora_inicio) {
        this.tiempoTranscurrido.set(Math.floor((Date.now() - r.hora_inicio) / 1000));
      }
      this.iniciarGPS();
      this.iniciarTemporizadorTiempo();
    }
  }

  // ── Envío a API ────────────────────────────────────

  private async enviarPosicion(p: PosicionPendiente): Promise<PosicionPendiente> {
    const actualizada = { ...p };

    if (!actualizada.sincronizado_principal) {
      const posAPI = await this.api.registrarPosicionPrincipal(
        p.recorrido_api_id,
        p.lat,
        p.lon,
        p.timestamp
      );
      actualizada.sincronizado_principal = !!posAPI;
      actualizada.posicion_api_id = posAPI?.id ?? actualizada.posicion_api_id;
    }

    if (!actualizada.sincronizado_auditoria) {
      actualizada.sincronizado_auditoria = await this.api.registrarPosicionAuditoria(
        p.recorrido_api_id,
        p.lat,
        p.lon,
        p.timestamp
      );
    }

    actualizada.sincronizado = !!actualizada.sincronizado_principal && !!actualizada.sincronizado_auditoria;
    return actualizada;
  }

  private async enviarHito(h: HitoPendiente): Promise<HitoPendiente> {
    const actualizada = { ...h };

    if (!actualizada.sincronizado_principal) {
      let posicionId = actualizada.posicion_api_id;
      if (!posicionId) {
        const posAPI = await this.api.registrarPosicionPrincipal(h.recorrido_api_id, h.lat, h.lon, h.timestamp);
        posicionId = posAPI?.id;
        actualizada.posicion_api_id = posicionId;
      }
      actualizada.sincronizado_principal = !!posicionId && (
        !h.foto_evidencia || await this.api.subirImagenPosicion(posicionId, h.foto_evidencia)
      );
    }

    if (!actualizada.sincronizado_auditoria) {
      actualizada.sincronizado_auditoria = await this.api.registrarHitoAuditoria(
        h.recorrido_api_id,
        h.lat,
        h.lon,
        h.distancia_acumulada,
        h.foto_evidencia,
        h.timestamp
      );
    }

    actualizada.sincronizado = !!actualizada.sincronizado_principal && !!actualizada.sincronizado_auditoria;
    return actualizada;
  }

  private async tomarFotoBase64(): Promise<string | null> {
    try {
      const foto = await Camera.getPhoto({
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        quality: 70
      });
      return foto.base64String ? `data:image/jpeg;base64,${foto.base64String}` : null;
    } catch {
      return null;
    }
  }
}

