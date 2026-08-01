import { Component, OnInit, ElementRef, ViewChild, AfterViewInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
  IonIcon, IonButtons, IonSpinner
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline, cameraOutline, navigateOutline } from 'ionicons/icons';
import { ApiService } from '../core/services/api.service';
import { PosicionAPI, HitoAPI } from '../core/models/models';

declare const L: any;

/** Extrae {lat, lon} de un campo geom tipo WKT "POINT(lon lat)" o GeoJSON */
function parseGeom(geom?: string): { lat: number; lon: number } | null {
  if (!geom) return null;
  try {
    const wkt = /POINT\s*\(\s*(-?\d+\.?\d*)\s+(-?\d+\.?\d*)\s*\)/i.exec(geom);
    if (wkt) return { lon: parseFloat(wkt[1]), lat: parseFloat(wkt[2]) };
    const gj = JSON.parse(geom);
    if (gj?.coordinates) return { lon: gj.coordinates[0], lat: gj.coordinates[1] };
  } catch { /* ignora, formato desconocido */ }
  return null;
}

@Component({
  selector: 'app-detalle-recorrido',
  standalone: true,
  imports: [
    CommonModule, DatePipe,
    IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonButtons, IonSpinner
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-button (click)="volver()">
            <ion-icon name="arrow-back-outline" slot="icon-only"></ion-icon>
          </ion-button>
        </ion-buttons>
        <ion-title>Detalle del Recorrido</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      @if (cargando()) {
        <div class="loading-box">
          <ion-spinner name="crescent"></ion-spinner>
          <span>Cargando información...</span>
        </div>
      }

      <div #mapaContainer id="mapa-detalle" class="mapa-detalle"></div>

      <div class="seccion">
        <h3><ion-icon name="navigate-outline"></ion-icon> Ubicaciones registradas: {{ posiciones().length }}</h3>
      </div>

      <div class="seccion">
        <h3><ion-icon name="camera-outline"></ion-icon> Evidencias fotográficas</h3>

        @if (hitos().length === 0 && !cargando()) {
          <p class="sin-datos">No hay evidencias registradas para este recorrido.</p>
        }

        <div class="galeria">
          @for (h of hitos(); track $index) {
            <div class="evidencia-card">
              @if (h.foto_evidencia) {
                <img [src]="h.foto_evidencia" alt="Evidencia" />
              } @else {
                <div class="sin-foto">Sin foto</div>
              }
              <div class="evidencia-info">
                <span>{{ (h.distancia_acumulada ?? 0) / 1000 | number:'1.2-2' }} km</span>
                <span>{{ h.capturado_ts ? (h.capturado_ts | date:'dd/MM/yyyy HH:mm') : '—' }}</span>
              </div>
            </div>
          }
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    ion-toolbar { --color: white; }
    .loading-box {
      display: flex; align-items: center; gap: 12px;
      padding: 20px; justify-content: center; color: #1a237e; font-size: 14px;
      ion-spinner { --color: #1a237e; }
    }
    .mapa-detalle { height: 240px; width: 100%; background: #c8d8e4; }
    .seccion { padding: 16px; }
    .seccion h3 {
      display: flex; align-items: center; gap: 8px;
      font-size: 15px; color: #1a237e; margin: 0 0 10px;
      ion-icon { font-size: 18px; }
    }
    .sin-datos { color: #999; font-size: 13px; }
    .galeria { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .evidencia-card {
      background: white; border-radius: 12px; overflow: hidden;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      img { width: 100%; height: 120px; object-fit: cover; display: block; }
      .sin-foto {
        height: 120px; display: flex; align-items: center; justify-content: center;
        background: #eee; color: #999; font-size: 12px;
      }
    }
    .evidencia-info {
      display: flex; flex-direction: column; gap: 2px;
      padding: 8px 10px; font-size: 11px; color: #555;
    }
  `]
})
export class DetalleRecorridoPage implements OnInit, AfterViewInit {

  @ViewChild('mapaContainer', { static: true }) mapaContainer!: ElementRef<HTMLDivElement>;

  cargando   = signal(true);
  posiciones = signal<PosicionAPI[]>([]);
  hitos      = signal<HitoAPI[]>([]);

  private recorridoId = '';
  private mapa: any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService
  ) {
    addIcons({ arrowBackOutline, cameraOutline, navigateOutline });
  }

  async ngOnInit() {
    this.recorridoId = this.route.snapshot.paramMap.get('id') ?? '';
    if (!this.recorridoId) { this.router.navigate(['/portal-ciudadano']); return; }

    const [posiciones, hitos] = await Promise.all([
      this.apiService.obtenerPosicionesRecorrido(this.recorridoId),
      this.apiService.obtenerHitosRecorrido(this.recorridoId)
    ]);
    this.posiciones.set(posiciones);
    this.hitos.set(hitos);
    this.cargando.set(false);
  }

  async ngAfterViewInit() {
    await this.inicializarMapa();
  }

  private async inicializarMapa() {
    try {
      if (typeof (window as any).L === 'undefined') {
        await this.cargarLeaflet();
      }
      const L = (window as any).L;
      const el = this.mapaContainer.nativeElement;

      const puntos = this.posiciones()
        .map(p => parseGeom(p.geom))
        .filter((p): p is { lat: number; lon: number } => !!p);

      const centro = puntos[0] ?? { lat: 4.7110, lon: -74.0721 };

      this.mapa = L.map(el, { zoomControl: true, attributionControl: false })
        .setView([centro.lat, centro.lon], 14);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '© OpenStreetMap'
      }).addTo(this.mapa);

      if (puntos.length > 0) {
        const latlngs = puntos.map(p => [p.lat, p.lon]) as [number, number][];
        L.polyline(latlngs, { color: '#1a237e', weight: 3 }).addTo(this.mapa);
        L.marker(latlngs[latlngs.length - 1]).addTo(this.mapa);
        this.mapa.fitBounds(latlngs);
      }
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

  volver() {
    this.router.navigate(['/portal-ciudadano']);
  }
}