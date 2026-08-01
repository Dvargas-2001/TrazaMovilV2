import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
  IonIcon, IonButtons, IonSpinner, IonModal
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  arrowBackOutline, cameraOutline, closeCircleOutline, locationOutline,
  timeOutline, navigateOutline, trashOutline
} from 'ionicons/icons';
import { StorageService } from '../core/services/storage.service';
import { FotoLocal } from '../core/models/models';

@Component({
  selector: 'app-galeria',
  standalone: true,
  imports: [
    CommonModule, DatePipe,
    IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
    IonIcon, IonButtons, IonSpinner, IonModal
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-button (click)="volver()">
            <ion-icon name="arrow-back-outline" slot="icon-only"></ion-icon>
          </ion-button>
        </ion-buttons>
        <ion-title>Galería de Evidencias</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="cargarFotos()">
            <ion-icon name="camera-outline" slot="icon-only"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>

      @if (cargando()) {
        <div class="loading-box">
          <ion-spinner name="crescent"></ion-spinner>
          <span>Cargando fotografías...</span>
        </div>
      }

      @if (!cargando() && fotos().length === 0) {
        <div class="empty-box">
          <ion-icon name="camera-outline"></ion-icon>
          <p>No hay evidencias fotográficas guardadas.</p>
          <p class="sub">Las fotos tomadas durante los recorridos aparecerán aquí.</p>
        </div>
      }

      <div class="galeria-grid">
        @for (foto of fotos(); track $index) {
          <div class="foto-card" (click)="abrirFoto(foto)">
            <img [src]="foto.base64" alt="Evidencia {{ $index + 1 }}" />
            <div class="foto-info">
              <span class="fecha">{{ foto.timestamp | date:'dd/MM/yy HH:mm' }}</span>
              <span class="distancia">{{ (foto.distancia_acumulada / 1000) | number:'1.2-2' }} km</span>
            </div>
            @if (foto.velocidad !== undefined) {
              <div class="velocidad-badge">
                {{ (foto.velocidad * 3.6) | number:'1.1-1' }} km/h
              </div>
            }
          </div>
        }
      </div>

      @if (fotos().length > 0) {
        <div class="contador">
          {{ fotos().length }} foto(s) registrada(s)
        </div>
      }

      <!-- Modal para ver foto completa -->
      <ion-modal
        [isOpen]="!!fotoSeleccionada()"
        [canDismiss]="true"
        [breakpoints]="[0, 0.85]"
        [initialBreakpoint]="0.85"
        (didDismiss)="cerrarFoto()"
      >
        <ng-template>
          @if (fotoSeleccionada(); as foto) {
            <div class="foto-completa">
              <div class="foto-completa-header">
                <h2>Evidencia fotográfica</h2>
                <ion-button fill="clear" (click)="cerrarFoto()">
                  <ion-icon name="close-circle-outline" slot="icon-only"></ion-icon>
                </ion-button>
              </div>
              <img [src]="foto.base64" alt="Evidencia completa" class="foto-img" />
              <div class="foto-detalles">
                <div class="detalle-item">
                  <ion-icon name="time-outline"></ion-icon>
                  <span>{{ foto.timestamp | date:'dd/MM/yyyy HH:mm:ss' }}</span>
                </div>
                <div class="detalle-item">
                  <ion-icon name="location-outline"></ion-icon>
                  <span>{{ foto.lat | number:'1.4-4' }}, {{ foto.lon | number:'1.4-4' }}</span>
                </div>
                <div class="detalle-item">
                  <ion-icon name="navigate-outline"></ion-icon>
                  <span>{{ (foto.distancia_acumulada / 1000) | number:'1.2-2' }} km acumulados</span>
                </div>
                @if (foto.velocidad !== undefined) {
                  <div class="detalle-item">
                    <ion-icon name="navigate-outline"></ion-icon>
                    <span>{{ (foto.velocidad * 3.6) | number:'1.1-1' }} km/h</span>
                  </div>
                }
              </div>
            </div>
          }
        </ng-template>
      </ion-modal>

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
      .sub { font-size: 12px; color: #ccc; margin-top: -4px; }
    }

    .galeria-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      padding: 12px;
    }

    .foto-card {
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      cursor: pointer;
      position: relative;

      img {
        width: 100%;
        height: 130px;
        object-fit: cover;
        display: block;
      }

      .foto-info {
        display: flex;
        justify-content: space-between;
        padding: 8px 10px;
        font-size: 11px;
        color: #555;

        .fecha { color: #888; }
        .distancia { font-weight: 600; color: #1a237e; }
      }

      .velocidad-badge {
        position: absolute;
        top: 6px;
        right: 6px;
        background: rgba(0,0,0,0.6);
        color: white;
        font-size: 10px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 8px;
      }
    }

    .contador {
      text-align: center;
      padding: 12px 20px 24px;
      font-size: 13px;
      color: #888;
    }

    .foto-completa {
      padding: 16px;

      .foto-completa-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12px;

        h2 {
          margin: 0;
          font-size: 18px;
          font-weight: 700;
          color: #1a237e;
        }
        ion-icon { font-size: 24px; color: #666; }
      }

      .foto-img {
        width: 100%;
        max-height: 50vh;
        object-fit: contain;
        border-radius: 12px;
        background: #000;
        margin-bottom: 12px;
      }

      .foto-detalles {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .detalle-item {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        color: #444;

        ion-icon { font-size: 16px; color: #1a237e; min-width: 16px; }
      }
    }
  `]
})
export class GaleriaPage implements OnInit {

  fotos = signal<FotoLocal[]>([]);
  cargando = signal(true);
  fotoSeleccionada = signal<FotoLocal | null>(null);

  constructor(
    private storage: StorageService,
    private router: Router
  ) {
    addIcons({
      arrowBackOutline, cameraOutline, closeCircleOutline,
      locationOutline, timeOutline, navigateOutline, trashOutline
    });
  }

  async ngOnInit() {
    await this.cargarFotos();
  }

  async cargarFotos() {
    this.cargando.set(true);
    const todas = await this.storage.obtenerFotosLocal();
    // Ordenar más recientes primero
    todas.sort((a, b) => b.timestamp - a.timestamp);
    this.fotos.set(todas);
    this.cargando.set(false);
  }

  abrirFoto(foto: FotoLocal) {
    this.fotoSeleccionada.set(foto);
  }

  cerrarFoto() {
    this.fotoSeleccionada.set(null);
  }

  volver() {
    this.router.navigate(['/configuracion']);
  }
}

