import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon,
  IonButtons, IonModal, IonCard, IonCardContent, AlertController, ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  playCircle, stopCircle, wifiOutline, wifiOff, locationOutline,
  timeOutline, navigateOutline, carOutline, mapOutline, cameraOutline,
  closeCircleOutline, checkmarkCircleOutline, alertCircleOutline, arrowBackOutline
} from 'ionicons/icons';
import { TrackingService } from '../core/services/tracking.service';
import { StorageService } from '../core/services/storage.service';
import { Recorrido } from '../core/models/models';

@Component({
  selector: 'app-recorrido',
  standalone: true,
  imports: [
    DatePipe, IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
    IonIcon, IonButtons, IonModal, IonCard, IonCardContent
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
          <div class="net-badge" [class.online]="tracking.online()" [class.offline]="!tracking.online()">
            <ion-icon [name]="tracking.online() ? 'wifi-outline' : 'wifi-off'"></ion-icon>
            {{ tracking.online() ? 'Online' : 'Offline' }}
          </div>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>

      <!-- Mapa placeholder -->
      <div class="mapa-placeholder" [class.activo]="tracking.estaActivo()">
        <div class="mapa-inner">
          <ion-icon name="map-outline"></ion-icon>
          <span>Vista de Mapa GPS</span>
          @if (tracking.estaActivo()) {
            <div class="coords-live">
              📍 {{ tracking.latitudActual() | number:'1.5-5' }},
              {{ tracking.longitudActual() | number:'1.5-5' }}
            </div>
          }
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-box">
          <ion-icon name="car-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Vehículo</span>
            <span class="stat-val">{{ recorrido()?.vehiculo ?? '—' }}</span>
          </div>
        </div>

        <div class="stat-box">
          <ion-icon name="map-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Ruta</span>
            <span class="stat-val">{{ recorrido()?.ruta ?? '—' }}</span>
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

        <div class="stat-box highlight">
          <ion-icon name="navigate-outline"></ion-icon>
          <div class="stat-data">
            <span class="stat-lbl">Distancia</span>
            <span class="stat-val">{{ distanciaKm() }} km</span>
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

      <!-- Botones -->
      <div class="action-area">
        @if (!tracking.estaActivo()) {
          <ion-button expand="block" class="btn-iniciar" (click)="iniciarRecorrido()">
            <ion-icon name="play-circle" slot="start"></ion-icon>
            Iniciar Recorrido
          </ion-button>
        } @else {
          <ion-button expand="block" color="danger" class="btn-detener" (click)="detenerRecorrido()">
            <ion-icon name="stop-circle" slot="start"></ion-icon>
            Detener Recorrido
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
    ion-toolbar {
      --color: white;
      transition: --background 0.3s;
    }
    .net-badge {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      margin-right: 8px;
      &.online { background: rgba(0,200,83,0.2); color: #00ff6a; }
      &.offline { background: rgba(213,0,0,0.2); color: #ff5252; }
      ion-icon { font-size: 14px; }
    }

    .mapa-placeholder {
      height: 200px;
      background: #c8d8e4;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      overflow: hidden;
      transition: background 0.3s;
      &.activo { background: #b2dfdb; }
      &::before {
        content: '';
        position: absolute;
        inset: 0;
        background: repeating-linear-gradient(
          0deg, transparent, transparent 30px,
          rgba(0,0,0,0.04) 30px, rgba(0,0,0,0.04) 31px
        ), repeating-linear-gradient(
          90deg, transparent, transparent 30px,
          rgba(0,0,0,0.04) 30px, rgba(0,0,0,0.04) 31px
        );
      }
    }
    .mapa-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      z-index: 1;
      ion-icon { font-size: 48px; color: rgba(0,0,0,0.3); }
      span { font-size: 14px; color: rgba(0,0,0,0.5); font-weight: 500; }
      .coords-live {
        font-size: 12px;
        color: #1a237e;
        background: white;
        padding: 4px 10px;
        border-radius: 20px;
        font-weight: 600;
      }
    }

    .stats-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      padding: 12px 12px 0;
    }

    .stat-box {
      background: white;
      border-radius: 12px;
      padding: 12px;
      display: flex;
      align-items: center;
      gap: 10px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.06);
      &.highlight {
        background: #1a237e;
        ion-icon { color: #00c853; }
        .stat-lbl { color: rgba(255,255,255,0.7); }
        .stat-val { color: white; }
      }
      ion-icon { font-size: 22px; color: #1a237e; min-width: 22px; }
    }
    .stat-data {
      display: flex;
      flex-direction: column;
      min-width: 0;
      .stat-lbl { font-size: 10px; color: #888; text-transform: uppercase; letter-spacing: 0.5px; }
      .stat-val { font-size: 13px; font-weight: 700; color: #222; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    }

    .alerta-suspendido {
      margin: 12px;
      background: #fce4ec;
      border-radius: 10px;
      padding: 12px 16px;
      color: #c62828;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      ion-icon { font-size: 20px; }
    }

    .action-area {
      padding: 16px 12px 24px;
    }

    .btn-iniciar {
      --background: #00c853;
      --background-activated: #00b049;
      --color: #000;
      --border-radius: 12px;
      --padding-top: 16px;
      --padding-bottom: 16px;
      font-size: 16px;
      font-weight: 700;
    }
    .btn-detener {
      --border-radius: 12px;
      --padding-top: 16px;
      --padding-bottom: 16px;
      font-size: 16px;
      font-weight: 700;
    }

    .hito-modal {
      padding: 28px 24px;
      text-align: center;
      .hito-icon { font-size: 48px; margin-bottom: 8px; }
      h2 { font-size: 22px; font-weight: 800; color: #1a237e; margin: 0 0 8px; }
      p { color: #444; font-size: 15px; margin: 0 0 4px; }
      .sub { color: #888; font-size: 13px; margin-bottom: 20px; }
    }
    .hito-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .btn-foto {
      --background: #1a237e;
      --border-radius: 10px;
    }
  `]
})
export class RecorridoPage implements OnInit {
  recorrido = this.tracking.recorrido;

  distanciaKm = computed(() =>
    (this.tracking.distanciaAcumulada() / 1000).toFixed(2)
  );

  constructor(
    public tracking: TrackingService,
    private storage: StorageService,
    private router: Router,
    private alert: AlertController,
    private toast: ToastController
  ) {
    addIcons({
      playCircle, stopCircle, wifiOutline, wifiOff, locationOutline,
      timeOutline, navigateOutline, carOutline, mapOutline, cameraOutline,
      closeCircleOutline, checkmarkCircleOutline, alertCircleOutline, arrowBackOutline
    });
  }

  async ngOnInit() {
    // Si no hay recorrido activo, cargar config y crear uno
    if (!this.tracking.recorrido()) {
      const config = await this.storage.obtenerConfiguracion();
      if (!config) {
        this.router.navigate(['/configuracion']);
      }
    }
  }

  async iniciarRecorrido() {
    const config = await this.storage.obtenerConfiguracion();
    if (!config) {
      this.router.navigate(['/configuracion']);
      return;
    }

    const recorrido: Recorrido = {
      id: this.storage.generarIdRecorrido(),
      vehiculo: config.vehiculo,
      placa: config.placa,
      interno: config.interno,
      ruta: config.ruta,
      hora_inicio: Date.now(),
      estado: 'ACTIVO',
      distancia_total: 0
    };

    await this.tracking.iniciarRecorrido(recorrido);
    this.mostrarToast('Recorrido iniciado ✓', 'success');
  }

  async detenerRecorrido() {
    const alerta = await this.alert.create({
      header: 'Detener Recorrido',
      message: '¿Estás seguro de que deseas detener el recorrido actual?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Detener',
          role: 'destructive',
          handler: async () => {
            await this.tracking.detenerRecorrido();
            this.mostrarToast('Recorrido detenido', 'warning');
          }
        }
      ]
    });
    await alerta.present();
  }

  async registrarHitoConFoto(tomarFoto: boolean) {
    await this.tracking.registrarHitoConFoto(tomarFoto);
    this.mostrarToast(tomarFoto ? 'Hito con foto registrado ✓' : 'Hito registrado ✓', 'success');
  }

  async volver() {
    if (this.tracking.estaActivo()) {
      const alerta = await this.alert.create({
        header: 'Recorrido activo',
        message: 'Hay un recorrido activo. Puedes volver a configuración sin detenerlo.',
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: 'Ir a Configuración', handler: () => this.router.navigate(['/configuracion']) }
        ]
      });
      await alerta.present();
    } else {
      this.router.navigate(['/configuracion']);
    }
  }

  private async mostrarToast(mensaje: string, color: string) {
    const t = await this.toast.create({
      message: mensaje,
      duration: 2000,
      color,
      position: 'top'
    });
    await t.present();
  }
}
