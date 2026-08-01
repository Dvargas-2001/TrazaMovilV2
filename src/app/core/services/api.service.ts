import { Injectable } from '@angular/core';
import { CapacitorHttp } from '@capacitor/core';
import { ResultadoDobleEnvio, Ruta, RecorridoAPI, Vehiculo, PosicionAPI, HitoAPI} from '../models/models';

export const API_BASE = 'https://apirecoleccion.gonzaloandreslucio.com/api';
export const AUDITORIA_BASE = 'https://apirecoleccion.gonzaloandreslucio.com/api';
export const PERFIL_ID = '7ec24c4b-49fc-4ca4-9852-96943001c9e9';
export const ID_PROYECTO = '7ec24c4b-49fc-4ca4-9852-96943001c9e9';

const HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };
const HTTP_TIMEOUT_MS = 10000;

function conTimeout<T>(promesa: Promise<T>, tiempoMs = HTTP_TIMEOUT_MS): Promise<T | null> {
  return Promise.race([
    promesa,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), tiempoMs))
  ]);
}

async function get<T>(url: string): Promise<T | null> {
  try {
    const res = await conTimeout(CapacitorHttp.get({ url, headers: HEADERS }));
    return res && res.status >= 200 && res.status < 300 ? res.data as T : null;
  } catch (error) {
    console.error(`GET ${url}`, error);
    return null;
  }
}

async function post<T>(url: string, body: object): Promise<T | null> {
  try {
    const res = await conTimeout(CapacitorHttp.post({
      url,
      headers: HEADERS,
      data: body
    }));
    return res && res.status >= 200 && res.status < 300 ? res.data as T : null;
  } catch (error) {
    console.error(`POST ${url}`, error);
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  async obtenerVehiculos(): Promise<Vehiculo[]> {
    const res = await get<{ data?: Vehiculo[] } | Vehiculo[]>(
      `${API_BASE}/vehiculos?perfil_id=${PERFIL_ID}&id_proyecto=${ID_PROYECTO}`
    );
    return Array.isArray(res) ? res : res?.data ?? [];
  }

  async obtenerRutas(): Promise<Ruta[]> {
    const res = await get<{ data?: Ruta[] } | Ruta[]>(
      `${API_BASE}/rutas?perfil_id=${PERFIL_ID}&id_proyecto=${ID_PROYECTO}`
    );
    return Array.isArray(res) ? res : res?.data ?? [];
  }

  async obtenerMisRecorridos(): Promise<RecorridoAPI[]> {
    const res = await get<{ data?: RecorridoAPI[] } | RecorridoAPI[]>(
      `${API_BASE}/misrecorridos?perfil_id=${PERFIL_ID}&id_proyecto=${ID_PROYECTO}`
    );
    return Array.isArray(res) ? res : res?.data ?? [];
  }

  async hayRecorridoActivo(): Promise<boolean> {
    const lista = await this.obtenerMisRecorridos();
    return lista.some((r) => {
      const estado = (r.estado ?? '').toLowerCase();
      return estado.includes('curso') || estado.includes('activo');
    });
  }

  async iniciarRecorrido(ruta_id: string, vehiculo_id: string): Promise<RecorridoAPI | null> {
    const raw = await post<any>(`${API_BASE}/recorridos/iniciar`, {
      perfil_id: PERFIL_ID,
      id_proyecto: ID_PROYECTO,
      ruta_id,
      vehiculo_id
    });
    return raw ? (raw.data ?? raw) as RecorridoAPI : null;
  }

  async finalizarRecorrido(recorrido_id: string): Promise<boolean> {
    const res = await post<unknown>(`${API_BASE}/recorridos/${recorrido_id}/finalizar`, {
      perfil_id: PERFIL_ID,
      id_proyecto: ID_PROYECTO
    });
    return res !== null;
  }

  async registrarPosicionPrincipal(
    recorrido_id: string,
    lat: number,
    lon: number,
    timestamp = Date.now()
  ): Promise<PosicionAPI | null> {
    const raw = await post<any>(`${API_BASE}/recorridos/${recorrido_id}/posiciones`, {
      perfil_id: PERFIL_ID,
      id_proyecto: ID_PROYECTO,
      lat,
      lon,
      capturado_ts: new Date(timestamp).toISOString()
    });
    return raw ? (raw.data ?? raw) as PosicionAPI : null;
  }

  async registrarPosicionAuditoria(
    recorrido_id: string,
    lat: number,
    lon: number,
    timestamp = Date.now()
  ): Promise<boolean> {
    const res = await post<unknown>(`${AUDITORIA_BASE}/auditoria/posiciones`, {
      perfil_id: PERFIL_ID,
      id_proyecto: ID_PROYECTO,
      recorrido_id,
      lat,
      lon,
      latitud: lat,
      longitud: lon,
      capturado_ts: new Date(timestamp).toISOString()
    });
    return res !== null;
  }

  async registrarPosicionDoble(
    recorrido_id: string,
    lat: number,
    lon: number,
    timestamp = Date.now()
  ): Promise<ResultadoDobleEnvio> {
    const posicion = await this.registrarPosicionPrincipal(recorrido_id, lat, lon, timestamp);
    const auditoriaOk = await this.registrarPosicionAuditoria(recorrido_id, lat, lon, timestamp);
    return {
      principalOk: !!posicion,
      auditoriaOk,
      posicion: posicion ?? undefined
    };
  }

  async registrarHitoAuditoria(
    recorrido_id: string,
    lat: number,
    lon: number,
    distancia_acumulada: number,
    foto_evidencia: string | null,
    timestamp = Date.now()
  ): Promise<boolean> {
    const res = await post<unknown>(`${AUDITORIA_BASE}/auditoria/hitos`, {
      perfil_id: PERFIL_ID,
      id_proyecto: ID_PROYECTO,
      recorrido_id,
      lat,
      lon,
      latitud: lat,
      longitud: lon,
      distancia_acumulada,
      foto_evidencia,
      capturado_ts: new Date(timestamp).toISOString()
    });
    return res !== null;
  }

  async subirImagenPosicion(posicion_id: string, foto_evidencia: string): Promise<boolean> {
    const res = await post<unknown>(
      `${API_BASE}/recorridos/posiciones/${posicion_id}/imagen`,
      {
        perfil_id: PERFIL_ID,
        id_proyecto: ID_PROYECTO,
        foto_evidencia,
        imagen_base64: foto_evidencia
      }
    );
    return res !== null;
  }

  /** Consulta pública: posiciones GPS registradas de un recorrido */
  async obtenerPosicionesRecorrido(recorrido_id: string): Promise<PosicionAPI[]> {
    const res = await get<{ data?: PosicionAPI[] } | PosicionAPI[]>(
      `${API_BASE}/recorridos/${recorrido_id}/posiciones?perfil_id=${PERFIL_ID}&id_proyecto=${ID_PROYECTO}`
    );
    return Array.isArray(res) ? res : res?.data ?? [];
  }

  /** Consulta pública: hitos/evidencias fotográficas de un recorrido */
  async obtenerHitosRecorrido(recorrido_id: string): Promise<HitoAPI[]> {
    const res = await get<{ data?: HitoAPI[] } | HitoAPI[]>(
      `${AUDITORIA_BASE}/auditoria/hitos?recorrido_id=${recorrido_id}&perfil_id=${PERFIL_ID}&id_proyecto=${ID_PROYECTO}`
    );
    return Array.isArray(res) ? res : res?.data ?? [];
  }
}