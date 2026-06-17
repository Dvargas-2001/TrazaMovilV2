export interface Posicion {
  id?: number;
  latitud: number;
  longitud: number;
  timestamp: number;
  id_proyecto: string;
  id_recorrido?: string;
  sincronizado: boolean;
}

export interface Hito {
  id?: number;
  distancia_acumulada: number;
  timestamp: number;
  latitud: number;
  longitud: number;
  foto_evidencia: string | null;
  id_proyecto: string;
  id_recorrido?: string;
  sincronizado: boolean;
}

export interface Recorrido {
  id: string;
  vehiculo: string;
  placa: string;
  interno: string;
  ruta: string;
  hora_inicio: number;
  hora_fin?: number;
  estado: 'ACTIVO' | 'DETENIDO' | 'SUSPENDIDO';
  distancia_total: number;
}

export interface ConfiguracionServicio {
  vehiculo: string;
  placa: string;
  interno: string;
  ruta: string;
}

export interface TramaGPS {
  id_proyecto: string;
  id_recorrido: string;
  latitud: number;
  longitud: number;
  timestamp: number;
  vehiculo: string;
  ruta: string;
}

export interface TramaHito {
  id_proyecto: string;
  id_recorrido: string;
  distancia_acumulada: number;
  timestamp: number;
  latitud: number;
  longitud: number;
  foto_evidencia: string | null;
}
