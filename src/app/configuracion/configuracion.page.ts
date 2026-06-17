import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
  IonIcon, IonItem, IonLabel, IonSelect, IonSelectOption, IonInput,
  IonButtons, ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { carOutline, mapOutline, playCircleOutline, logOutOutline, documentTextOutline } from 'ionicons/icons';
import { StorageService } from '../core/services/storage.service';
import { ConfiguracionServicio } from '../core/models/models';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [
    FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
    IonIcon, IonItem, IonLabel, IonSelect, IonSelectOption, IonInput, IonButtons
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Configuración de Servicio</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="cerrarSesion()">
            <ion-icon name="log-out-outline" slot="icon-only"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="config-header">
        <ion-icon name="document-text-outline"></ion-icon>
        <div>
          <h2>Datos del Viaje</h2>
          <p>Configure los datos antes de iniciar el recorrido</p>
        </div>
      </div>

      <div class="form-card">
        <div class="field-group">
          <label>Vehículo / Placa</label>
          <div class="field-wrap">
            <ion-icon name="car-outline"></ion-icon>
            <input
              type="text"
              [(ngModel)]="config.placa"
              placeholder="Ej: ABC-123"
              (input)="config.placa = config.placa.toUpperCase()"
            />
          </div>
        </div>

        <div class="field-group">
          <label>Número Interno</label>
          <div class="field-wrap">
            <ion-icon name="keypad-outline"></ion-icon>
            <input
              type="text"
              [(ngModel)]="config.interno"
              placeholder="Ej: 045"
            />
          </div>
        </div>

        <div class="field-group">
          <label>Ruta</label>
          <div class="field-wrap">
            <ion-icon name="map-outline"></ion-icon>
            <input
              type="text"
              [(ngModel)]="config.ruta"
              placeholder="Ej: Ruta Norte - Terminal"
            />
          </div>
        </div>

        <div class="field-group">
          <label>Vehículo / Tipo</label>
          <div class="field-wrap">
            <ion-icon name="bus-outline"></ion-icon>
            <select [(ngModel)]="config.vehiculo">
              <option value="">Seleccionar tipo...</option>
              <option value="Bus Urbano">Bus Urbano</option>
              <option value="Buseta">Buseta</option>
              <option value="Microbús">Microbús</option>
              <option value="Camioneta">Camioneta</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
        </div>
      </div>

      @if (configGuardada()) {
        <div class="resumen-card">
          <h3>Configuración guardada</h3>
          <div class="resumen-item">
            <span class="resumen-label">Placa</span>
            <span class="resumen-value">{{ config.placa }}</span>
          </div>
          <div class="resumen-item">
            <span class="resumen-label">Interno</span>
            <span class="resumen-value">{{ config.interno }}</span>
          </div>
          <div class="resumen-item">
            <span class="resumen-label">Ruta</span>
            <span class="resumen-value">{{ config.ruta }}</span>
          </div>
          <div class="resumen-item">
            <span class="resumen-label">Tipo</span>
            <span class="resumen-value">{{ config.vehiculo }}</span>
          </div>
        </div>
      }

      <ion-button
        expand="block"
        class="btn-iniciar"
        (click)="iniciarRecorrido()"
        [disabled]="!formularioValido()"
      >
        <ion-icon name="play-circle-outline" slot="start"></ion-icon>
        Iniciar Recorrido
      </ion-button>
    </ion-content>
  `,
  styles: [`
    ion-toolbar { --background: #1a237e; --color: white; }

    .config-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px 0 20px;
      ion-icon { font-size: 40px; color: #1a237e; }
      h2 { margin: 0; font-size: 18px; font-weight: 700; color: #1a237e; }
      p { margin: 4px 0 0; font-size: 13px; color: #666; }
    }

    .form-card {
      background: white;
      border-radius: 16px;
      padding: 20px;
      margin-bottom: 16px;
      box-shadow: 0 2px 12px rgba(0,0,0,0.08);
    }

    .field-group {
      margin-bottom: 16px;
      label {
        display: block;
        font-size: 11px;
        font-weight: 700;
        color: #666;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 6px;
      }
    }

    .field-wrap {
      display: flex;
      align-items: center;
      border: 1.5px solid #e0e0e0;
      border-radius: 10px;
      padding: 0 12px;
      background: #f8f9ff;
      &:focus-within { border-color: #1a237e; }
      ion-icon { color: #888; font-size: 18px; min-width: 18px; }
      input, select {
        flex: 1;
        border: none;
        background: transparent;
        padding: 12px 10px;
        font-size: 15px;
        outline: none;
        color: #222;
        &::placeholder { color: #bbb; }
      }
      select { cursor: pointer; }
    }

    .resumen-card {
      background: #e8f5e9;
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 16px;
      border-left: 4px solid #00c853;
      h3 { margin: 0 0 12px; font-size: 14px; color: #2e7d32; font-weight: 700; }
    }

    .resumen-item {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      .resumen-label { font-size: 13px; color: #555; }
      .resumen-value { font-size: 13px; font-weight: 600; color: #1a237e; }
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
      margin-top: 8px;
    }
  `]
})
export class ConfiguracionPage implements OnInit {
  config: ConfiguracionServicio = { vehiculo: '', placa: '', interno: '', ruta: '' };
  configGuardada = signal(false);

  constructor(
    private storage: StorageService,
    private router: Router,
    private toast: ToastController
  ) {
    addIcons({ carOutline, mapOutline, playCircleOutline, logOutOutline, documentTextOutline });
  }

  async ngOnInit() {
    const guardada = await this.storage.obtenerConfiguracion();
    if (guardada) {
      this.config = guardada;
      this.configGuardada.set(true);
    }
  }

  formularioValido(): boolean {
    return !!this.config.placa && !!this.config.interno && !!this.config.ruta && !!this.config.vehiculo;
  }

  async iniciarRecorrido() {
    if (!this.formularioValido()) return;
    await this.storage.guardarConfiguracion(this.config);
    this.configGuardada.set(true);
    this.router.navigate(['/recorrido']);
  }

  cerrarSesion() {
    this.router.navigate(['/login']);
  }
}
