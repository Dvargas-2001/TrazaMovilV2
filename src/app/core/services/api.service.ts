import { Injectable } from '@angular/core';
import { CapacitorHttp, HttpOptions } from '@capacitor/core';
import { TramaGPS, TramaHito } from '../models/models';

const API_PRINCIPAL = 'https://api.seminario2.com/api';
const API_AUDITORIA = 'https://auditoria.docente.com/api';

@Injectable({ providedIn: 'root' })
export class ApiService {

  async enviarPosicion(trama: TramaGPS): Promise<boolean> {
    try {
      const options: HttpOptions = {
        url: `${API_PRINCIPAL}/posiciones`,
        headers: { 'Content-Type': 'application/json' },
        data: trama
      };
      await CapacitorHttp.post(options);

      // Auditoría del docente
      await CapacitorHttp.post({
        url: `${API_AUDITORIA}/posiciones`,
        headers: { 'Content-Type': 'application/json' },
        data: trama
      });

      return true;
    } catch {
      return false;
    }
  }

  async enviarHito(trama: TramaHito): Promise<boolean> {
    try {
      const options: HttpOptions = {
        url: `${API_PRINCIPAL}/hitos`,
        headers: { 'Content-Type': 'application/json' },
        data: trama
      };
      await CapacitorHttp.post(options);

      await CapacitorHttp.post({
        url: `${API_AUDITORIA}/hitos`,
        headers: { 'Content-Type': 'application/json' },
        data: trama
      });

      return true;
    } catch {
      return false;
    }
  }

  async enviarPosicionesBatch(tramas: TramaGPS[]): Promise<boolean> {
    try {
      await CapacitorHttp.post({
        url: `${API_PRINCIPAL}/posiciones/batch`,
        headers: { 'Content-Type': 'application/json' },
        data: { posiciones: tramas }
      });
      await CapacitorHttp.post({
        url: `${API_AUDITORIA}/posiciones/batch`,
        headers: { 'Content-Type': 'application/json' },
        data: { posiciones: tramas }
      });
      return true;
    } catch {
      return false;
    }
  }

  async enviarHitosBatch(tramas: TramaHito[]): Promise<boolean> {
    try {
      await CapacitorHttp.post({
        url: `${API_PRINCIPAL}/hitos/batch`,
        headers: { 'Content-Type': 'application/json' },
        data: { hitos: tramas }
      });
      await CapacitorHttp.post({
        url: `${API_AUDITORIA}/hitos/batch`,
        headers: { 'Content-Type': 'application/json' },
        data: { hitos: tramas }
      });
      return true;
    } catch {
      return false;
    }
  }
}
