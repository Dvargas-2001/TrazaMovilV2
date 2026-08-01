import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
  IonIcon, IonButtons, IonSpinner, IonRefresher, IonRefresherContent
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  logOutOutline, refreshOutline, carOutline, mapOutline,
  timeOutline, checkmarkCircleOutline, alertCircleOutline, hourglassOutline,
  eyeOutline, chevronForwardOutline, listOutline, busOutline,
  calendarOutline, cameraOutline, locationOutline, personCircleOutline
} from 'ionicons/icons';
import { ApiService } from '../core/services/api.service';
import { AuthService } from '../core/services/auth.service';
import { RecorridoAPI, Usuario } from '../core/models/models';

interface RecorridoConResumen extends RecorridoAPI {
  placaVehiculo: string;
  cantidadUbicaciones: number;
  cantidadEvidencias: number;
}

@Component({
  selector: 'app-portal-ciudadano',
  standalone: true,
  imports: [
    CommonModule, DatePipe,
    IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
    IonIcon, IonButtons, IonSpinner, IonRefresher, IonRefresherContent
  ],
  template: `
    <ion-header>
      <ion-toolbar class="tb-ciudadano">
        <ion-title>
          <ion-icon name="eye-outline"></ion-icon>
          Portal Ciudadano
        </ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="cargar()">
            <ion-icon name="refresh-outline" slot="icon-only"></ion-icon>
          </ion-button>
          <ion-button (click)="cerrarSesion()">
            <ion-icon name="log-out-outline" slot="icon-only"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" (ionRefresh)="onRefresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <!-- Bienvenida -->
      <div class="hero">
        <div class="hero-icon">
          <ion-icon name="person-circle-outline"></ion-icon>
        </div>
        <div class="hero-text">
          <h1>Bienvenido, {{ usuarioActual()?.nombre ?? usuarioActual()?.usuario ?? 'Ciudadano' }}</h1>
          <p>Consulta los recorridos registrados y revisa su información.</p>
        </div>
      </div>

      <!-- Contador -->
      @if (!cargando()) {
        <div class="contador">
          <ion-icon name="list-outline"></ion-icon>
          <span>{{ recorridos().length }} recorrido(s) disponible(s)</span>
        </div>
      }

      @if (cargando()) {
        <div class="loading-box">
          <ion-spinner name="crescent"></ion-spinner>
          <span>Cargando recorridos...</span>
        </div>
      }

      @if (!cargando() && recorridos().length === 0) {
        <div class="empty-box">
          <ion-icon name="hourglass-outline"></ion-icon>
          <p>No hay recorridos disponibles para consultar.</p>
        </div>
      }

      <div class="lista">
        @for (r of recorridos(); track r.id; let i = $index) {
          <div class="recorrido-card" [class]="'acento-' + estadoClase(r.estado)">
            <div class="card-top">
              <div class="card-titulo">
                <ion-icon name="bus-outline"></ion-icon>
                Recorrido #{{ (i + 1).toString().padStart(3, '0') }}
              </div>
              <div class="estado-badge" [class]="estadoClase(r.estado)">
                <ion-icon [name]="estadoIcono(r.estado)"></ion-icon>
                {{ r.estado ?? 'Desconocido' }}
              </div>
            </div>

            <div class="card-datos">
              <div class="dato">
                <ion-icon name="calendar-outline"></ion-icon>
                <span class="dato-label">Fecha</span>
                <span class="dato-valor">{{ r.created_at | date:'dd/MM/yyyy' }}</span>
              </div>
              <div class="dato">
                <ion-icon name="car-outline"></ion-icon>
                <span class="dato-label">Vehículo</span>
                <span class="dato-valor">{{ r.placaVehiculo }}</span>
              </div>
              <div class="dato">
                <ion-icon name="location-outline"></ion-icon>
                <span class="dato-label">Ubicaciones registradas</span>
                <span class="dato-valor">{{ r.cantidadUbicaciones }}</span>
              </div>
              <div class="dato">
                <ion-icon name="camera-outline"></ion-icon>
                <span class="dato-label">Evidencias</span>
                <span class="dato-valor">
                  @if (r.cantidadEvidencias > 0) {
                    {{ r.cantidadEvidencias }} foto(s)
                  } @else {
                    <span class="sin-evidencias">Sin fotografías</span>
                  }
                </span>
              </div>
            </div>

            <ion-button expand="block" fill="outline" class="btn-detalle" (click)="verDetalle(r)">
              Ver detalle
              <ion-icon name="chevron-forward-outline" slot="end"></ion-icon>
            </ion-button>
          </div>
        }
      </div>
    </ion-content>
  `,
  styles: [`
    .tb-ciudadano {
      --background: var(--brand-navy, #0D47A1);
      --color: white;
      ion-title {
        display: flex; align-items: center; gap: 8px; font-weight: 600;
        ion-icon { font-size: 18px; }
      }
    }

    .hero {
      display: flex; align-items: center; gap: 14px;
      margin: 14px; padding: 16px;
      background: linear-gradient(135deg, var(--brand-navy, #0D47A1), #1565c0);
      border-radius: var(--brand-radius, 16px);
      color: white;
    }
    .hero-icon {
      width: 46px; height: 46px; min-width: 46px;
      background: rgba(255,255,255,0.18);
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      ion-icon { font-size: 26px; }
    }
    .hero-text {
      h1 { font-size: 15px; font-weight: 700; margin: 0 0 2px; }
      p { font-size: 12px; margin: 0; opacity: 0.85; line-height: 1.3; }
    }

    .contador {
      display: flex; align-items: center; gap: 6px;
      margin: 0 14px 10px; font-size: 12px; font-weight: 600;
      color: var(--brand-navy, #0D47A1);
      ion-icon { font-size: 15px; }
    }

    .loading-box {
      display: flex; align-items: center; gap: 12px;
      padding: 40px 20px; justify-content: center;
      color: var(--brand-navy, #0D47A1); font-size: 15px;
      ion-spinner { --color: var(--brand-navy, #0D47A1); }
    }

    .empty-box {
      display: flex; flex-direction: column; align-items: center;
      padding: 60px 20px; gap: 12px; color: #aaa;
      ion-icon { font-size: 56px; }
      p { font-size: 15px; margin: 0; }
    }

    .lista { padding: 0 14px 16px; display: flex; flex-direction: column; gap: 12px; }

    .recorrido-card {
      background: white;
      border-radius: var(--brand-radius, 16px);
      padding: 16px;
      box-shadow: 0 3px 12px rgba(13, 71, 161, 0.08);
      border-left: 4px solid #bbb;

      &.acento-en-curso   { border-left-color: var(--brand-green, #2E7D32); }
      &.acento-finalizado { border-left-color: var(--brand-navy, #0D47A1); }
      &.acento-otro       { border-left-color: #e65100; }
    }

    .card-top {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 12px;
    }

    .card-titulo {
      display: flex; align-items: center; gap: 6px;
      font-size: 14px; font-weight: 700; color: var(--brand-ink, #212121);
      ion-icon { font-size: 17px; color: var(--brand-navy, #0D47A1); }
    }

    .estado-badge {
      display: flex; align-items: center; gap: 4px;
      font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 20px;
      &.en-curso   { background: #e8f5e9; color: var(--brand-green, #2E7D32); }
      &.finalizado { background: #e3f2fd; color: var(--brand-navy, #0D47A1); }
      &.otro       { background: #fff3e0; color: #e65100; }
      ion-icon { font-size: 12px; }
    }

    .card-datos {
      display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px;
    }

    .dato {
      display: flex; align-items: center; gap: 8px; font-size: 12.5px;
      ion-icon { font-size: 16px; color: var(--brand-navy, #0D47A1); min-width: 16px; }
      .dato-label { color: #888; min-width: 150px; }
      .dato-valor { color: var(--brand-ink, #212121); font-weight: 600; }
      .sin-evidencias { color: #999; font-weight: 500; font-style: italic; }
    }

    .btn-detalle {
      --border-radius: 10px;
      --border-color: var(--brand-navy, #0D47A1);
      --color: var(--brand-navy, #0D47A1);
      font-size: 13px; font-weight: 600; margin: 0;
    }
  `]
})
export class PortalCiudadanoPage implements OnInit {

  recorridos = signal<RecorridoConResumen[]>([]);
  cargando   = signal(true);
  usuarioActual = signal<Usuario | null>(null);

  constructor(
    private apiService: ApiService,
    private auth: AuthService,
    private router: Router
  ) {
    addIcons({
      logOutOutline, refreshOutline, carOutline, mapOutline,
      timeOutline, checkmarkCircleOutline, alertCircleOutline, hourglassOutline,
      eyeOutline, chevronForwardOutline, listOutline, busOutline,
      calendarOutline, cameraOutline, locationOutline, personCircleOutline
    });
  }

  async ngOnInit() {
    const esCiudadano = await this.auth.esCiudadano();
    if (!esCiudadano) {
      this.router.navigate(['/login']);
      return;
    }
    this.usuarioActual.set(await this.auth.obtenerUsuarioActual());
    await this.cargar();
  }

  async cargar() {
    this.cargando.set(true);

    const [lista, vehiculos] = await Promise.all([
      this.apiService.obtenerMisRecorridos(),
      this.apiService.obtenerVehiculos()
    ]);

    lista.sort((a, b) =>
      new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime()
    );

    const mapaPlacas = new Map(vehiculos.map(v => [v.id, v.placa]));

    const listaConResumen: RecorridoConResumen[] = await Promise.all(
      lista.map(async (r) => {
        const [posiciones, hitos] = await Promise.all([
          this.apiService.obtenerPosicionesRecorrido(r.id),
          this.apiService.obtenerHitosRecorrido(r.id)
        ]);
        return {
          ...r,
          placaVehiculo: mapaPlacas.get(r.vehiculo_id) ?? '—',
          cantidadUbicaciones: posiciones.length,
          cantidadEvidencias: hitos.filter(h => !!h.foto_evidencia).length
        };
      })
    );

    this.recorridos.set(listaConResumen);
    this.cargando.set(false);
  }

  async onRefresh(event: any) {
    await this.cargar();
    event.target.complete();
  }

  verDetalle(r: RecorridoConResumen) {
    this.router.navigate(['/portal-ciudadano', r.id]);
  }

  estadoClase(estado?: string): string {
    const e = (estado ?? '').toLowerCase();
    if (e.includes('curso')) return 'en-curso';
    if (e.includes('finaliz')) return 'finalizado';
    return 'otro';
  }

  estadoIcono(estado?: string): string {
    const e = (estado ?? '').toLowerCase();
    if (e.includes('curso')) return 'alert-circle-outline';
    if (e.includes('finaliz')) return 'checkmark-circle-outline';
    return 'hourglass-outline';
  }

  async cerrarSesion() {
    await this.auth.cerrarSesion();
    this.router.navigate(['/login']);
  }
}