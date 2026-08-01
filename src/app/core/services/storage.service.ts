import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import {
  RecorridoLocal, PosicionPendiente, HitoPendiente, ConfiguracionLocal, FotoLocal
} from '../models/models';
import { ID_PROYECTO, PERFIL_ID } from './api.service';

@Injectable({ providedIn: 'root' })
export class StorageService {

  /** Expone el perfil_id del grupo para uso en otros servicios */
  readonly PERFIL_ID = PERFIL_ID;
  readonly ID_PROYECTO = ID_PROYECTO;

  // ── Configuración ──────────────────────────────────
  async guardarConfiguracion(config: ConfiguracionLocal): Promise<void> {
    await Preferences.set({ key: 'configuracion', value: JSON.stringify(config) });
  }

  async obtenerConfiguracion(): Promise<ConfiguracionLocal | null> {
    const { value } = await Preferences.get({ key: 'configuracion' });
    return value ? JSON.parse(value) : null;
  }

  // ── Recorrido activo ───────────────────────────────
  async guardarRecorrido(recorrido: RecorridoLocal): Promise<void> {
    await Preferences.set({ key: 'recorrido_activo', value: JSON.stringify(recorrido) });
  }

  async obtenerRecorrido(): Promise<RecorridoLocal | null> {
    const { value } = await Preferences.get({ key: 'recorrido_activo' });
    return value ? JSON.parse(value) : null;
  }

  async limpiarRecorrido(): Promise<void> {
    await Preferences.remove({ key: 'recorrido_activo' });
  }

  // ── Posiciones offline ─────────────────────────────
  async guardarPosicionOffline(p: PosicionPendiente): Promise<void> {
    const lista = await this.obtenerPosicionesOffline();
    lista.push(p);
    await Preferences.set({ key: 'posiciones_offline', value: JSON.stringify(lista) });
  }

  async obtenerPosicionesOffline(): Promise<PosicionPendiente[]> {
    const { value } = await Preferences.get({ key: 'posiciones_offline' });
    return value ? JSON.parse(value) : [];
  }

  async limpiarPosicionesOffline(): Promise<void> {
    await Preferences.remove({ key: 'posiciones_offline' });
  }

  // ── Hitos offline ──────────────────────────────────
  async guardarHitoOffline(h: HitoPendiente): Promise<void> {
    const lista = await this.obtenerHitosOffline();
    lista.push(h);
    await Preferences.set({ key: 'hitos_offline', value: JSON.stringify(lista) });
  }

  async obtenerHitosOffline(): Promise<HitoPendiente[]> {
    const { value } = await Preferences.get({ key: 'hitos_offline' });
    return value ? JSON.parse(value) : [];
  }

  async limpiarHitosOffline(): Promise<void> {
    await Preferences.remove({ key: 'hitos_offline' });
  }

  // ── Fotos locales (galería) ────────────────────────
  async guardarFotoLocal(foto: FotoLocal): Promise<void> {
    const lista = await this.obtenerFotosLocal();
    lista.push(foto);
    // Mantener máximo 100 fotos para no saturar el almacenamiento
    if (lista.length > 100) {
      lista.splice(0, lista.length - 100);
    }
    await Preferences.set({ key: 'fotos_locales', value: JSON.stringify(lista) });
  }

  async obtenerFotosLocal(): Promise<FotoLocal[]> {
    const { value } = await Preferences.get({ key: 'fotos_locales' });
    return value ? JSON.parse(value) : [];
  }

  async obtenerFotosPorRecorrido(recorridoApiId: string): Promise<FotoLocal[]> {
    const todas = await this.obtenerFotosLocal();
    return todas.filter(f => f.recorrido_api_id === recorridoApiId);
  }

  async limpiarFotosLocal(): Promise<void> {
    await Preferences.remove({ key: 'fotos_locales' });
  }
}

