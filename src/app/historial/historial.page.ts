import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DatePipe, CommonModule } from '@angular/common';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
  IonIcon, IonButtons, IonSpinner, IonRefresher, IonRefresherContent
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  arrowBackOutline, refreshOutline, carOutline, mapOutline,
  timeOutline, checkmarkCircleOutline, alertCircleOutline, hourglassOutline
} from 'ionicons/icons';
import { ApiService } from '../core/services/api.service';
import { RecorridoAPI } from '../core/models/models';

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
    IonIcon, IonButtons, IonSpinner, IonRefresher, IonRefresherContent
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-button (click)="volver()">
            <ion-icon name="arrow-back-outline" slot="icon-only"></ion-icon>
          </ion-button>
        </ion-buttons>
        <ion-title>Mis Recorridos</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="cargar()">
            <ion-icon name="refresh-outline" slot="icon-only"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>

      <ion-refresher slot="fixed" (ionRefresh)="onRefresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      @if (cargando()) {
        <div class="loading-box">
          <ion-spinner name="crescent"></ion-spinner>
          <span>Cargando recorridos...</span>
        </div>
      }

      @if (!cargando() && recorridos().length === 0) {
        <div class="empty-box">
          <ion-icon name="hourglass-outline"></ion-icon>
          <p>No hay recorridos registrados aún.</p>
        </div>
      }

      <div class="lista">
        @for (r of recorridos(); track r.id) {
          <div class="recorrido-card">
            <div class="card-header">
              <div class="estado-badge" [class]="estadoClase(r.estado)">
                <ion-icon [name]="estadoIcono(r.estado)"></ion-icon>
                {{ r.estado ?? 'Desconocido' }}
              </div>
              <span class="fecha">{{ r.created_at | date:'dd/MM/yyyy HH:mm' }}</span>
            </div>

            <div class="card-body">
              <div class="dato">
                <ion-icon name="map-outline"></ion-icon>
                <span>Ruta ID: {{ r.ruta_id | slice:0:8 }}...</span>
              </div>
              <div class="dato">
                <ion-icon name="car-outline"></ion-icon>
                <span>Vehículo ID: {{ r.vehiculo_id | slice:0:8 }}...</span>
              </div>
              <div class="dato id-dato">
                <ion-icon name="time-outline"></ion-icon>
                <span>ID: {{ r.id | slice:0:13 }}...</span>
              </div>
            </div>
          </div>
        }
      </div>

    </ion-content>
  `,
  styles: [`
    ion-toolbar { --background: #1a237e; --color: white; }

    .loading-box {
      display: flex; align-items: center; gap: 12px;
      padding: 40px 20px; justify-content: center;
      color: #1a237e; font-size: 15px;
      ion-spinner { --color: #1a237e; }
    }

    .empty-box {
      display: flex; flex-direction: column; align-items: center;
      padding: 60px 20px; gap: 12px; color: #aaa;
      ion-icon { font-size: 56px; }
      p { font-size: 15px; margin: 0; }
    }

    .lista { padding: 12px; display: flex; flex-direction: column; gap: 10px; }

    .recorrido-card {
      background: white; border-radius: 14px; overflow: hidden;
      box-shadow: 0 2px 10px rgba(0,0,0,0.08);
    }

    .card-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 14px; background: #f5f6ff;
      border-bottom: 1px solid #eee;
    }

    .estado-badge {
      display: flex; align-items: center; gap: 5px;
      font-size: 12px; font-weight: 700; padding: 4px 10px;
      border-radius: 20px;
      &.en-curso  { background: #e8f5e9; color: #2e7d32; }
      &.finalizado { background: #e3f2fd; color: #1565c0; }
      &.otro      { background: #fff3e0; color: #e65100; }
      ion-icon { font-size: 14px; }
    }

    .fecha { font-size: 12px; color: #888; }

    .card-body { padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }

    .dato {
      display: flex; align-items: center; gap: 8px; font-size: 13px; color: #444;
      ion-icon { font-size: 16px; color: #1a237e; min-width: 16px; }
    }
    .id-dato { color: #aaa; font-size: 11px; }
  `]
})
export class HistorialPage implements OnInit {

  recorridos = signal<RecorridoAPI[]>([]);
  cargando   = signal(true);

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {
    addIcons({
      arrowBackOutline, refreshOutline, carOutline, mapOutline,
      timeOutline, checkmarkCircleOutline, alertCircleOutline, hourglassOutline
    });
  }

  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    const lista = await this.apiService.obtenerMisRecorridos();
    // Ordenar más recientes primero
    lista.sort((a, b) =>
      new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime()
    );
    this.recorridos.set(lista);
    this.cargando.set(false);
  }

  async onRefresh(event: any) {
    await this.cargar();
    event.target.complete();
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

  volver() {
    this.router.navigate(['/configuracion']);
  }
}
