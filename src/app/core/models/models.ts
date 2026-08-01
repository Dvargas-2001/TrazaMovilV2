export interface Perfil {
  id: string;
  nombre_perfil: string;
  created_at?: string;
  updated_at?: string;
}

export interface Vehiculo {
  id: string;
  perfil_id: string;
  placa: string;
  marca?: string;
  modelo?: string;
  activo?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Ruta {
  id: string;
  perfil_id: string;
  nombre_ruta: string;
  color_hex?: string;
  shape?: string;
  created_at?: string;
  updated_at?: string;
}

export interface RecorridoAPI {
  id: string;
  perfil_id: string;
  ruta_id: string;
  vehiculo_id: string;
  estado?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PosicionAPI {
  id: string;
  recorrido_id: string;
  geom?: string;
  capturado_ts?: string;
}

export type EstadoRecorrido = 'ACTIVO' | 'DETENIDO' | 'SUSPENDIDO';

export interface RecorridoLocal {
  api_id: string;
  ruta_id: string;
  vehiculo_id: string;
  nombre_ruta: string;
  placa_vehiculo: string;
  marca_vehiculo?: string;
  hora_inicio: number;
  hora_fin?: number;
  estado: EstadoRecorrido;
  distancia_total: number;
  /** Nombre del conductor que inició el recorrido */
  nombre_conductor?: string;
}

export interface PosicionPendiente {
  recorrido_api_id: string;
  perfil_id: string;
  id_proyecto: string;
  lat: number;
  lon: number;
  timestamp: number;
  sincronizado: boolean;
  sincronizado_principal?: boolean;
  sincronizado_auditoria?: boolean;
  posicion_api_id?: string;
  /** Velocidad en m/s */
  velocidad?: number;
  /** Precisión en metros */
  precision?: number;
}

export interface HitoPendiente {
  recorrido_api_id: string;
  perfil_id: string;
  id_proyecto: string;
  lat: number;
  lon: number;
  timestamp: number;
  distancia_acumulada: number;
  foto_evidencia: string | null;
  sincronizado: boolean;
  sincronizado_principal?: boolean;
  sincronizado_auditoria?: boolean;
  posicion_api_id?: string;
}

export interface ConfiguracionLocal {
  vehiculo_id: string;
  ruta_id: string;
  placa_vehiculo: string;
  marca_vehiculo?: string;
  nombre_ruta: string;
}

export interface ResultadoDobleEnvio {
  principalOk: boolean;
  auditoriaOk: boolean;
  posicion?: PosicionAPI;
}

/** Foto guardada localmente para la galería */
export interface FotoLocal {
  /** Base64 de la foto */
  base64: string;
  /** Timestamp de captura */
  timestamp: number;
  /** Latitud */
  lat: number;
  /** Longitud */
  lon: number;
  /** ID del recorrido */
  recorrido_api_id: string;
  /** Distancia acumulada al momento de la foto */
  distancia_acumulada: number;
  /** Velocidad al momento de la foto */
  velocidad?: number;
  /** Precisión al momento de la foto */
  precision?: number;
}

// ── Autenticación y roles ────────────────────────────
export type TipoUsuario = 'CONDUCTOR' | 'CIUDADANO';

export interface Usuario {
  usuario: string;
  tipo: TipoUsuario;
  nombre?: string;
}

// ── Consulta pública (ciudadano) ─────────────────────
export interface HitoAPI {
  id?: string;
  recorrido_id?: string;
  lat?: number;
  lon?: number;
  latitud?: number;
  longitud?: number;
  distancia_acumulada?: number;
  foto_evidencia?: string | null;
  capturado_ts?: string;
}
