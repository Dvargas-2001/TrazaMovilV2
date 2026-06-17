import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { Posicion, Hito, Recorrido, ConfiguracionServicio } from '../models/models';

const ID_PROYECTO = '7ec24c4b-49fc-4ca4-9852-96943001c9e9';

@Injectable({ providedIn: 'root' })
export class StorageService {

  readonly ID_PROYECTO = ID_PROYECTO;

  async guardarConfiguracion(config: ConfiguracionServicio): Promise<void> {
    await Preferences.set({ key: 'configuracion', value: JSON.stringify(config) });
  }

  async obtenerConfiguracion(): Promise<ConfiguracionServicio | null> {
    const { value } = await Preferences.get({ key: 'configuracion' });
    return value ? JSON.parse(value) : null;
  }

  async guardarRecorrido(recorrido: Recorrido): Promise<void> {
    await Preferences.set({ key: 'recorrido_activo', value: JSON.stringify(recorrido) });
  }

  async obtenerRecorrido(): Promise<Recorrido | null> {
    const { value } = await Preferences.get({ key: 'recorrido_activo' });
    return value ? JSON.parse(value) : null;
  }

  async limpiarRecorrido(): Promise<void> {
    await Preferences.remove({ key: 'recorrido_activo' });
  }

  // --- Posiciones offline ---
  async guardarPosicionOffline(posicion: Posicion): Promise<void> {
    const existentes = await this.obtenerPosicionesOffline();
    existentes.push(posicion);
    await Preferences.set({ key: 'posiciones_offline', value: JSON.stringify(existentes) });
  }

  async obtenerPosicionesOffline(): Promise<Posicion[]> {
    const { value } = await Preferences.get({ key: 'posiciones_offline' });
    return value ? JSON.parse(value) : [];
  }

  async limpiarPosicionesOffline(): Promise<void> {
    await Preferences.remove({ key: 'posiciones_offline' });
  }

  // --- Hitos offline ---
  async guardarHitoOffline(hito: Hito): Promise<void> {
    const existentes = await this.obtenerHitosOffline();
    existentes.push(hito);
    await Preferences.set({ key: 'hitos_offline', value: JSON.stringify(existentes) });
  }

  async obtenerHitosOffline(): Promise<Hito[]> {
    const { value } = await Preferences.get({ key: 'hitos_offline' });
    return value ? JSON.parse(value) : [];
  }

  async limpiarHitosOffline(): Promise<void> {
    await Preferences.remove({ key: 'hitos_offline' });
  }

  generarIdRecorrido(): string {
    return 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
}
