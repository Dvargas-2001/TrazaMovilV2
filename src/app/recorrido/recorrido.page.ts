import { Component, OnInit, OnDestroy, signal, computed, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { Router } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon,
  IonButtons, IonModal, IonSpinner, AlertController, ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  cloudOfflineOutline, playCircle, stopCircle, wifiOutline, alertCircleOutline,
  locationOutline, timeOutline, navigateOutline, carOutline,
  mapOutline, cameraOutline, closeCircleOutline, checkmarkCircleOutline,
  arrowBackOutline, personOutline, imagesOutline, speedometerOutline
} from 'ionicons/icons';
import { TrackingService } from '../core/services/tracking.service';
import { StorageService } from '../core/services/storage.service';

// Leaflet se carga dinámicamente para compatibilidad con Capacitor
declare const L: any;

@Component({
  selector: 'app-recorrido',
  standalone: true,
  imports: [
    DatePipe, DecimalPipe,
    IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
    IonIcon, IonButtons, IonModal, IonSpinner
  ],
  template: `
    <ion-header>
      <ion-toolbar [color]="tracking.estaActivo() ? 'success' : 'primary'">
        <ion-buttons slot="start">
          <ion-button (click)="volver()">
            <ion-icon name="arrow-back-outline" slot="icon-only"></ion-icon>
          </ion-button>
        </ion-buttons>
        <ion-title>
          {{ tracking.estaActivo() ? '🔴 Recorrido Activo' : 'Operación' }}
        </ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="irGaleria()">
            <ion-icon name="images-outline" slot="icon-only"></ion-icon>
          </ion-button>
          <div class="net-badge" [class.online]="tracking.online()" [class.offline]="!tracking.online()">
            <ion-icon [name]="tracking.online() ? 'wifi-outline' : 'cloud-offline-outline'"></ion-icon>
            {{ tracking.online() ? 'Online' : 'Offline' }}
          </div>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>

      <!-- Mapa Leaflet -->
      <div #mapaContainer id="mapa-leaflet" class="mapa-leaflet"></div>

      <!-- Estado GPS -->
      <div class="gps-status" [class]="'gps-' + tracking.estadoGPS()">
        <ion-icon name="location-outline"></ion-icon>
        GPS: 
        @if (tracking.estadoGPS() === 'alta') { Señal Alta }
        @else if (tracking.estadoGPS() === 'media') { Señal Media }
        @else if (tracking.estadoGPS() === 'baja') { Señal Baja }
        @else { Sin señal }
        ({{ tracking.precisionActual() | number:'1.0-0' }}m)
      </div>

      <!-- Nombre conductor -->
      @if (recorrido()?.nombre_conductor) {
        <div class="conductor-info">
          <ion-icon name="person-outline"></ion-icon>
          Conductor: <strong>{{ recorrido()?.nombre_conductor }}</strong>
        </div>
      }

      <!-- Stats grid -->
      <div class="stats-grid">
        <div class="stat-box">
          <ion-icon name="car-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Vehículo</span>
            <span class="stat-val">{{ recorrido()?.placa_vehiculo ?? '—' }}</span>
          </div>
        </div>
        <div class="stat-box">
          <ion-icon name="map-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Ruta</span>
            <span class="stat-val">{{ recorrido()?.nombre_ruta ?? '—' }}</span>
          </div>
        </div>
        <div class="stat-box">
          <ion-icon name="time-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Inicio</span>
            <span class="stat-val">
              {{ recorrido()?.hora_inicio ? (recorrido()!.hora_inicio | date:'HH:mm:ss') : '—' }}
            </span>
          </div>
        </div>
        <div class="stat-box">
          <ion-icon name="time-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Tiempo Transcurrido</span>
            <span class="stat-val">{{ tiempoFormateado() }}</span>
          </div>
        </div>
        <div class="stat-box highlight">
          <ion-icon name="navigate-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Distancia</span>
            <span class="stat-val">{{ distanciaKm() }} km</span>
          </div>
        </div>
        <div class="stat-box">
          <ion-icon name="speedometer-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Velocidad</span>
            <span class="stat-val">{{ velocidadKmh() }} km/h</span>
          </div>
        </div>
        <div class="stat-box">
          <ion-icon name="location-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Latitud</span>
            <span class="stat-val">{{ tracking.latitudActual() | number:'1.4-4' }}</span>
          </div>
        </div>
        <div class="stat-box">
          <ion-icon name="location-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Longitud</span>
            <span class="stat-val">{{ tracking.longitudActual() | number:'1.4-4' }}</span>
          </div>
        </div>
      </div>

      @if (recorrido()?.estado === 'SUSPENDIDO') {
        <div class="alerta-suspendido">
          <ion-icon name="alert-circle-outline"></ion-icon>
          Recorrido SUSPENDIDO — superó 24 horas
        </div>
      }

      <!-- Acciones -->
      <div class="action-area">
        @if (!tracking.estaActivo()) {
          <ion-button expand="block" class="btn-iniciar" (click)="iniciarRecorrido()">
            <ion-icon name="play-circle" slot="start"></ion-icon>
            Iniciar Recorrido
          </ion-button>
} @else {
          <ion-button expand="block" class="btn-evidencia" (click)="registrarHitoConFoto(true)">
            <ion-icon name="camera-outline" slot="start"></ion-icon>
            Registrar Evidencia
          </ion-button>
          <ion-button
            expand="block"
            color="danger"
            class="btn-detener"
            (click)="detenerRecorrido()"
            [disabled]="finalizando()"
          >
            @if (finalizando()) {
              <ion-spinner name="crescent" slot="start"></ion-spinner>
              Finalizando...
            } @else {
              <ion-icon name="stop-circle" slot="start"></ion-icon>
              Detener Recorrido
            }
          </ion-button>
        }
                </div>

    </ion-content>

    <!-- Modal Hito -->
    <ion-modal
      [isOpen]="tracking.hitoModalVisible()"
      [canDismiss]="false"
      [breakpoints]="[0, 0.5]"
      [initialBreakpoint]="0.5"
    >
      <ng-template>
        <div class="hito-modal">
          <div class="hito-icon">🚩</div>
          <h2>Hito de Control</h2>
          <p>Alcanzaste <strong>{{ distanciaKm() }} km</strong> acumulados.</p>
          <p class="sub">¿Deseas registrar una evidencia fotográfica?</p>
          <div class="hito-actions">
            <ion-button expand="block" class="btn-foto" (click)="registrarHitoConFoto(true)">
              <ion-icon name="camera-outline" slot="start"></ion-icon>
              Tomar Foto
            </ion-button>
            <ion-button expand="block" fill="outline" color="medium" (click)="registrarHitoConFoto(false)">
              <ion-icon name="close-circle-outline" slot="start"></ion-icon>
              Omitir
            </ion-button>
          </div>
        </div>
      </ng-template>
    </ion-modal>
  `,
  styles: [`
    ion-toolbar { --color: white; }
    .net-badge {
      display: flex; align-items: center; gap: 4px;
      padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; margin-right: 8px;
      &.online  { background: rgba(0,200,83,0.2); color: #00ff6a; }
      &.offline { background: rgba(213,0,0,0.2);  color: #ff5252; }
      ion-icon { font-size: 14px; }
    }

    .gps-status {
      display: flex; align-items: center; gap: 6px;
      padding: 8px 14px; margin: 8px 12px 0; border-radius: 8px;
      font-size: 12px; font-weight: 600;
      ion-icon { font-size: 16px; }
      &.gps-alta  { background: #e8f5e9; color: #2e7d32; }
      &.gps-media { background: #fff8e1; color: #f57f17; }
      &.gps-baja  { background: #fce4ec; color: #c62828; }
      &.gps-none  { background: #f5f5f5; color: #757575; }
    }

    .conductor-info {
      display: flex; align-items: center; gap: 6px;
      padding: 6px 14px; margin: 4px 12px 0; font-size: 13px; color: #444;
      ion-icon { font-size: 16px; color: #1a237e; }
      strong { color: #1a237e; }
    }
      .btn-evidencia {
      --background: var(--brand-green, #2E7D32);
      --background-activated: #1b5e20;
      margin-bottom: 8px;
    }

    .mapa-leaflet {
      height: 240px;
      width: 100%;
      background: #c8d8e4;
      z-index: 1;
    }

    .stats-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 12px 12px 0;
    }
    .stat-box {
      background: white; border-radius: 12px; padding: 12px;
      display: flex; align-items: center; gap: 10px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.06);
      &.highlight { background: #1a237e;
        ion-icon { color: #00c853; }
        .stat-lbl { color: rgba(255,255,255,0.7); }
        .stat-val { color: white; }
      }
      ion-icon { font-size: 22px; color: #1a237e; min-width: 22px; }
    }
    .stat-data {
      display: flex; flex-direction: column; min-width: 0;
      .stat-lbl { font-size: 10px; color: #888; text-transform: uppercase; letter-spacing: 0.5px; }
      .stat-val { font-size: 13px; font-weight: 700; color: #222; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    }

    .alerta-suspendido {
      margin: 12px; background: #fce4ec; border-radius: 10px;
      padding: 12px 16px; color: #c62828; font-weight: 600;
      display: flex; align-items: center; gap: 8px; font-size: 14px;
      ion-icon { font-size: 20px; }
    }

    .action-area { padding: 16px 12px 24px; }
    .btn-iniciar {
      --background: #00c853; --background-activated: #00b049; --color: #000;
      --border-radius: 12px; --padding-top: 16px; --padding-bottom: 16px;
      font-size: 16px; font-weight: 700;
    }
    .btn-detener {
      --border-radius: 12px; --padding-top: 16px; --padding-bottom: 16px;
      font-size: 16px; font-weight: 700;
    }

    .hito-modal {
      padding: 28px 24px; text-align: center;
      .hito-icon { font-size: 48px; margin-bottom: 8px; }
      h2 { font-size: 22px; font-weight: 800; color: #1a237e; margin: 0 0 8px; }
      p { color: #444; font-size: 15px; margin: 0 0 4px; }
      .sub { color: #888; font-size: 13px; margin-bottom: 20px; }
    }
    .hito-actions { display: flex; flex-direction: column; gap: 10px; }
    .btn-foto { --background: #1a237e; --border-radius: 10px; }
  `]
})
export class RecorridoPage implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('mapaContainer', { static: true }) mapaContainer!: ElementRef<HTMLDivElement>;

  recorrido   = this.tracking.recorrido;
  distanciaKm = computed(() => {
    const d = this.tracking.distanciaAcumulada() / 1000;
    return d.toFixed(2);
  });
  velocidadKmh = computed(() => {
    const v = this.tracking.velocidadActual() * 3.6; // m/s -> km/h
    return v.toFixed(1);
  });
  finalizando = signal(false);
  tiempoFormateado = computed(() => {
    const seg = this.tracking.tiempoTranscurrido();
    const h = Math.floor(seg / 3600);
    const m = Math.floor((seg % 3600) / 60);
    const s = seg % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  });

  private mapa: any = null;
  private marcadorPosicion: any = null;
  private marcadorInicio: any = null;
  private marcadorFin: any = null;
  private polilinea: any = null;
  private puntosTrazado: [number, number][] = [];
private mapaListo = false;
  private usuarioInteractuando = false;  private intervalMapa: ReturnType<typeof setInterval> | null = null;
  private puntoInicialRegistrado = false;

  constructor(
    public tracking: TrackingService,
    private storage: StorageService,
    private router: Router,
    private alert: AlertController,
    private toast: ToastController
  ) {
    addIcons({
      playCircle, stopCircle, cloudOfflineOutline, wifiOutline,
      alertCircleOutline, locationOutline, timeOutline, navigateOutline,
      carOutline, mapOutline, cameraOutline, closeCircleOutline,
      checkmarkCircleOutline, arrowBackOutline, personOutline, imagesOutline,
      speedometerOutline
    });
  }

  async ngOnInit() {
    if (!this.tracking.recorrido()) {
      const config = await this.storage.obtenerConfiguracion();
      if (!config) { this.router.navigate(['/configuracion']); }
    }
  }

  async ngAfterViewInit() {
    await this.inicializarMapa();
    this.intervalMapa = setInterval(() => this.actualizarMapa(), 3000);
  }

  ngOnDestroy() {
    if (this.intervalMapa) clearInterval(this.intervalMapa);
    if (this.mapa) { this.mapa.remove(); this.mapa = null; }
  }

  private async inicializarMapa() {
    try {
      if (typeof (window as any).L === 'undefined') {
        await this.cargarLeaflet();
      }
      const L = (window as any).L;
      const el = this.mapaContainer.nativeElement;

      const lat0 = this.tracking.latitudActual() || 4.7110;
      const lon0 = this.tracking.longitudActual() || -74.0721;

      this.mapa = L.map(el, { zoomControl: true, attributionControl: false })
        .setView([lat0, lon0], 15);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap',
        detectRetina: true
      }).addTo(this.mapa);

      // Marcador de posición actual
      this.marcadorPosicion = L.circleMarker([lat0, lon0], {
        radius: 8, color: '#1a237e', fillColor: '#00c853', fillOpacity: 1, weight: 2
      }).addTo(this.mapa);

      // Marcador de punto inicial (verde)
      this.marcadorInicio = L.circleMarker([lat0, lon0], {
        radius: 12, color: '#1b5e20', fillColor: '#4caf50',
        fillOpacity: 0.8, weight: 3
      }).addTo(this.mapa).bindPopup('🏁 <b>Punto Inicial</b>');
      this.puntoInicialRegistrado = true;

      // Polilínea del trazado
      this.polilinea = L.polyline([], { color: '#1a237e', weight: 3 }).addTo(this.mapa);

      this.mapaListo = true;

      // Forzar recálculo del tamaño real del contenedor una vez que
      // ion-content terminó de renderizar (evita tiles en blanco al hacer zoom)
      setTimeout(() => {
        this.mapa?.invalidateSize();
      }, 300);

      // Detectar cuándo el usuario está interactuando manualmente con el mapa,
      // para no interrumpirlo con el auto-recentrado cada 3s
      this.mapa.on('dragstart zoomstart', () => { this.usuarioInteractuando = true; });
      this.mapa.on('dragend zoomend', () => {
        this.usuarioInteractuando = false;
        this.mapa?.invalidateSize();
      });
    } catch (e) {
      console.error('Leaflet init error:', e);
    }
  }

  private cargarLeaflet(): Promise<void> {
    return new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => resolve();
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  private actualizarMapa() {
    if (!this.mapaListo || !this.mapa) return;
    const lat = this.tracking.latitudActual();
    const lon = this.tracking.longitudActual();
    if (!lat || !lon) return;

    const pos: [number, number] = [lat, lon];
    this.marcadorPosicion?.setLatLng(pos);

    // Si es la primera posición, actualizar marcador de inicio
    if (this.puntosTrazado.length === 0 && this.marcadorInicio) {
      this.marcadorInicio.setLatLng(pos);
      this.marcadorInicio.setPopupContent('🏁 <b>Punto Inicial</b>');
    }

    // Agregar punto al trazado
    this.puntosTrazado.push(pos);
    this.polilinea?.setLatLngs(this.puntosTrazado);

    // Actualizar marcador de fin (rojo) siempre en la última posición
    if (this.marcadorFin) {
      this.marcadorFin.setLatLng(pos);
    } else {
      const L = (window as any).L;
      if (L) {
        this.marcadorFin = L.circleMarker(pos, {
          radius: 10, color: '#b71c1c', fillColor: '#f44336',
          fillOpacity: 0.8, weight: 3
        }).addTo(this.mapa).bindPopup('🏁 <b>Posición Actual</b>');
      }
    }

    // Solo recentrar automáticamente si el usuario no está
    // arrastrando o haciendo zoom en este momento
    if (!this.usuarioInteractuando) {
      this.mapa.panTo(pos, { animate: false });
    }
  }

  // ── Recorrido ──────────────────────────────────────
  async iniciarRecorrido() {
    const config = await this.storage.obtenerConfiguracion();
    if (!config) { this.router.navigate(['/configuracion']); return; }
    this.router.navigate(['/configuracion']);
  }

async detenerRecorrido() {
    const alerta = await this.alert.create({
      header: 'Finalizar Recorrido',
      message: `¿Estás seguro?\n\nDistancia: ${this.distanciaKm()} km\nTiempo: ${this.tiempoFormateado()}\n\nSe finalizará el recorrido en la API.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Finalizar',
          role: 'destructive',
          handler: async () => {
            this.finalizando.set(true);
            await this.tracking.detenerRecorrido();
            this.puntosTrazado = [];
            this.polilinea?.setLatLngs([]);
            if (this.marcadorFin) {
              this.marcadorFin.remove();
              this.marcadorFin = null;
            }
            this.finalizando.set(false);
            await this.mostrarToast('Recorrido finalizado ✓', 'success');
          }
        }
      ]
    });
    await alerta.present();
  }  

  async registrarHitoConFoto(tomarFoto: boolean) {
    await this.tracking.registrarHitoConFoto(tomarFoto);
    if (this.mapaListo && this.mapa) {
      const L = (window as any).L;
      const lat = this.tracking.latitudActual();
      const lon = this.tracking.longitudActual();
      if (lat && lon) {
        L.marker([lat, lon], {
          icon: L.divIcon({ html: '🚩', iconSize: [24, 24], className: '' })
        }).addTo(this.mapa).bindPopup(`Hito ${this.distanciaKm()} km`).openPopup();
      }
    }
    await this.mostrarToast(tomarFoto ? 'Hito con foto registrado ✓' : 'Hito registrado ✓', 'success');
  }

  irGaleria() {
    this.router.navigate(['/galeria']);
  }

  async volver() {
    if (this.tracking.estaActivo()) {
      const alerta = await this.alert.create({
        header: 'Recorrido activo',
        message: 'El recorrido sigue activo. Puedes volver a configuración sin detenerlo.',
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: 'Ir atrás', handler: () => this.router.navigate(['/configuracion']) }
        ]
      });
      await alerta.present();
    } else {
      this.router.navigate(['/configuracion']);
    }
  }

  private async mostrarToast(msg: string, color: string) {
    const t = await this.toast.create({ message: msg, duration: 2500, color, position: 'top' });
    await t.present();
  }
}

