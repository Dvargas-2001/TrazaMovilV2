import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
  IonIcon, IonButtons, IonSpinner, ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  carOutline, mapOutline, playCircleOutline, logOutOutline,
  documentTextOutline, refreshOutline, alertCircleOutline, checkmarkCircleOutline,
  personOutline, imagesOutline, cameraOutline
} from 'ionicons/icons';
import { StorageService } from '../core/services/storage.service';
import { ApiService } from '../core/services/api.service';
import { Vehiculo, Ruta, ConfiguracionLocal } from '../core/models/models';
import { TrackingService } from '../core/services/tracking.service';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [
    FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
    IonIcon, IonButtons, IonSpinner
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        @if (nombreConductor()) {
          <ion-buttons slot="start">
            <ion-icon name="person-outline" class="conductor-icon"></ion-icon>
          </ion-buttons>
        }
        <ion-title>
          @if (nombreConductor()) {
            {{ nombreConductor() }}
          } @else {
            Configuración de Servicio
          }
        </ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="irGaleria()">
            <ion-icon name="images-outline" slot="icon-only"></ion-icon>
          </ion-button>
          <ion-button (click)="recargarDatos()" [disabled]="cargando()">
            <ion-icon name="refresh-outline" slot="icon-only"></ion-icon>
          </ion-button>
          <ion-button (click)="cerrarSesion()">
            <ion-icon name="log-out-outline" slot="icon-only"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">

      <!-- Cabecera -->
      <div class="config-header">
        <ion-icon name="document-text-outline"></ion-icon>
        <div>
          <h2>Datos del Viaje</h2>
          <p>Seleccione vehículo y ruta para iniciar</p>
        </div>
      </div>

      <!-- Loading -->
      @if (cargando()) {
        <div class="loading-box">
          <ion-spinner name="crescent"></ion-spinner>
          <span>Cargando datos desde la API...</span>
        </div>
      }

      <!-- Error de carga -->
      @if (errorCarga() && !cargando()) {
        <div class="error-box">
          <ion-icon name="alert-circle-outline"></ion-icon>
          <div>
            <strong>Sin conexión a la API</strong>
            <p>Usando última configuración guardada si existe.</p>
          </div>
          <ion-button size="small" fill="outline" (click)="recargarDatos()">Reintentar</ion-button>
        </div>
      }

      <!-- Formulario -->
      @if (!cargando()) {
        @if (recorridoActivo()) {
          <div class="recorrido-activo-card">
            <div class="recorrido-activo-title">
              <ion-icon name="alert-circle-outline"></ion-icon>
              Recorrido activo detectado
            </div>
            <p>
              Hay un recorrido iniciado para el vehiculo
              <strong>{{ recorridoActivo()?.placa_vehiculo }}</strong>
              en la ruta
              <strong>{{ recorridoActivo()?.nombre_ruta }}</strong>.
            </p>
            <ion-button expand="block" color="success" (click)="continuarRecorrido()">
              Continuar y finalizar recorrido
            </ion-button>
          </div>
        }

        <div class="form-card">

          <!-- Selector Vehículo -->
          <div class="field-group">
            <label>Vehículo</label>
            <div class="field-wrap">
              <ion-icon name="car-outline"></ion-icon>
              <select [(ngModel)]="vehiculoSeleccionadoId" (change)="onVehiculoChange()">
                <option value="">Seleccionar vehículo...</option>
                @for (v of vehiculos(); track v.id) {
                  <option [value]="v.id">
                    {{ v.placa }}{{ v.marca ? ' — ' + v.marca : '' }}{{ v.modelo ? ' ' + v.modelo : '' }}
                  </option>
                }
              </select>
            </div>
            @if (vehiculos().length === 0 && !cargando()) {
              <small class="hint">No hay vehículos disponibles en la API.</small>
            }
          </div>

          <!-- Selector Ruta -->
          <div class="field-group">
            <label>Ruta</label>
            <div class="field-wrap">
              <ion-icon name="map-outline"></ion-icon>
              <select [(ngModel)]="rutaSeleccionadaId" (change)="onRutaChange()">
                <option value="">Seleccionar ruta...</option>
                @for (r of rutas(); track r.id) {
                  <option [value]="r.id">{{ r.nombre_ruta }}</option>
                }
              </select>
            </div>
            @if (rutas().length === 0 && !cargando()) {
              <small class="hint">No hay rutas disponibles en la API.</small>
            }
          </div>

        </div>

        <!-- Resumen -->
        @if (configGuardada()) {
          <div class="resumen-card">
            <h3>
              <ion-icon name="checkmark-circle-outline"></ion-icon>
              Configuración lista
            </h3>
            <div class="resumen-item">
              <span class="resumen-label">Vehículo</span>
              <span class="resumen-value">{{ config()?.placa_vehiculo }} {{ config()?.marca_vehiculo ?? '' }}</span>
            </div>
            <div class="resumen-item">
              <span class="resumen-label">Ruta</span>
              <span class="resumen-value">{{ config()?.nombre_ruta }}</span>
            </div>
          </div>
        }

        <!-- Botón historial -->
        <ion-button
          expand="block"
          fill="outline"
          color="primary"
          class="btn-historial"
          (click)="irHistorial()"
        >
          Mis Recorridos
        </ion-button>

        <!-- Botón iniciar -->
        <ion-button
          expand="block"
          class="btn-iniciar"
          (click)="iniciarRecorrido()"
          [disabled]="!!recorridoActivo() || !formularioValido() || iniciando()"
        >
          @if (iniciando()) {
            <ion-spinner name="crescent"></ion-spinner>
          } @else {
            <ion-icon name="play-circle-outline" slot="start"></ion-icon>
            Iniciar Recorrido
          }
        </ion-button>
      }

    </ion-content>
  `,
  styles: [`
    ion-toolbar { --background: #1a237e; --color: white; }
    .conductor-icon { font-size: 20px; margin-left: 8px; }

    .config-header {
      display: flex; align-items: center; gap: 12px;
      padding: 16px 0 20px;
      ion-icon { font-size: 40px; color: #1a237e; }
      h2 { margin: 0; font-size: 18px; font-weight: 700; color: #1a237e; }
      p { margin: 4px 0 0; font-size: 13px; color: #666; }
    }

    .loading-box {
      display: flex; align-items: center; gap: 12px;
      padding: 20px; background: #e8eaf6; border-radius: 12px;
      margin-bottom: 16px; color: #1a237e; font-size: 14px;
      ion-spinner { --color: #1a237e; }
    }

    .error-box {
      display: flex; align-items: flex-start; gap: 12px;
      padding: 14px; background: #fff3e0; border-radius: 12px;
      margin-bottom: 16px; border-left: 4px solid #ff9800;
      ion-icon { font-size: 24px; color: #e65100; margin-top: 2px; }
      strong { font-size: 14px; color: #e65100; }
      p { margin: 4px 0 0; font-size: 12px; color: #bf360c; }
      ion-button { margin-left: auto; }
    }

    .recorrido-activo-card {
      background: #e8f5e9; border-radius: 12px; padding: 16px;
      margin-bottom: 16px; border-left: 4px solid #00c853;
      box-shadow: 0 2px 12px rgba(0,0,0,0.08);

      .recorrido-activo-title {
        display: flex; align-items: center; gap: 8px;
        color: #1b5e20; font-size: 15px; font-weight: 800;
        margin-bottom: 8px;
      }

      ion-icon { font-size: 20px; }
      p { margin: 0 0 12px; font-size: 13px; color: #2e7d32; line-height: 1.35; }
    }

    .form-card {
      background: white; border-radius: 16px;
      padding: 20px; margin-bottom: 16px;
      box-shadow: 0 2px 12px rgba(0,0,0,0.08);
    }

    .field-group {
      margin-bottom: 16px;
      label {
        display: block; font-size: 11px; font-weight: 700;
        color: #666; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;
      }
      .hint { color: #e65100; font-size: 11px; margin-top: 4px; display: block; }
    }

    .field-wrap {
      display: flex; align-items: center;
      border: 1.5px solid #e0e0e0; border-radius: 10px;
      padding: 0 12px; background: #f8f9ff;
      &:focus-within { border-color: #1a237e; }
      ion-icon { color: #888; font-size: 18px; min-width: 18px; }
      select {
        flex: 1; border: none; background: transparent;
        padding: 12px 10px; font-size: 15px; outline: none; color: #222; cursor: pointer;
      }
    }

    .resumen-card {
      background: #e8f5e9; border-radius: 12px; padding: 16px;
      margin-bottom: 16px; border-left: 4px solid #00c853;
      h3 {
        margin: 0 0 10px; font-size: 14px; color: #2e7d32; font-weight: 700;
        display: flex; align-items: center; gap: 6px;
        ion-icon { font-size: 18px; }
      }
    }
    .resumen-item {
      display: flex; justify-content: space-between; padding: 3px 0;
      .resumen-label { font-size: 12px; color: #555; }
      .resumen-value { font-size: 13px; font-weight: 600; color: #1a237e; }
    }

    .btn-historial {
      --border-radius: 12px; margin-bottom: 10px;
    }

    .btn-iniciar {
      --background: #00c853; --background-activated: #00b049;
      --color: #000; --border-radius: 12px;
      --padding-top: 16px; --padding-bottom: 16px;
      font-size: 16px; font-weight: 700;
    }
  `]
})
export class ConfiguracionPage implements OnInit {

  vehiculos = signal<Vehiculo[]>([]);
  rutas     = signal<Ruta[]>([]);
  cargando  = signal(true);
  errorCarga = signal(false);
  configGuardada = signal(false);
  iniciando = signal(false);
  config    = signal<ConfiguracionLocal | null>(null);
  recorridoActivo = signal(this.tracking.recorrido());
  nombreConductor = signal('');

  vehiculoSeleccionadoId = '';
  rutaSeleccionadaId     = '';

  constructor(
    private storage: StorageService,
    private apiService: ApiService,
    private tracking: TrackingService,
    private router: Router,
    private toast: ToastController,
    private auth: AuthService
  ) {
    addIcons({
      carOutline, mapOutline, playCircleOutline, logOutOutline,
      documentTextOutline, refreshOutline, alertCircleOutline, checkmarkCircleOutline,
      personOutline, imagesOutline, cameraOutline
    });
  }

  async ngOnInit() {
    // Obtener nombre del conductor
    const usuario = await this.auth.obtenerUsuarioActual();
    this.nombreConductor.set(usuario?.nombre ?? usuario?.usuario ?? '');

    // Restaurar selección previa
    const guardada = await this.storage.obtenerConfiguracion();
    if (guardada) {
      this.config.set(guardada);
      this.vehiculoSeleccionadoId = guardada.vehiculo_id;
      this.rutaSeleccionadaId     = guardada.ruta_id;
      this.configGuardada.set(true);
    }
    const recorrido = this.tracking.recorrido() ?? await this.storage.obtenerRecorrido();
    this.recorridoActivo.set(recorrido?.estado === 'ACTIVO' ? recorrido : null);
    await this.cargarDatosAPI();
  }

  async recargarDatos() {
    await this.cargarDatosAPI();
  }

  private async cargarDatosAPI() {
    this.cargando.set(true);
    this.errorCarga.set(false);
    try {
      const [vehiculos, rutas] = await Promise.all([
        this.apiService.obtenerVehiculos(),
        this.apiService.obtenerRutas()
      ]);
      this.vehiculos.set(vehiculos);
      this.rutas.set(rutas);
      if (vehiculos.length === 0 && rutas.length === 0) {
        this.errorCarga.set(true);
      }
    } catch {
      this.errorCarga.set(true);
    } finally {
      this.cargando.set(false);
    }
  }

  onVehiculoChange() {
    this._actualizarConfig();
  }

  onRutaChange() {
    this._actualizarConfig();
  }

  private _actualizarConfig() {
    const v = this.vehiculos().find(x => x.id === this.vehiculoSeleccionadoId);
    const r = this.rutas().find(x => x.id === this.rutaSeleccionadaId);
    if (v && r) {
      const cfg: ConfiguracionLocal = {
        vehiculo_id:   v.id,
        ruta_id:       r.id,
        placa_vehiculo: v.placa,
        marca_vehiculo: v.marca,
        nombre_ruta:   r.nombre_ruta
      };
      this.config.set(cfg);
      this.configGuardada.set(true);
    } else {
      this.configGuardada.set(false);
    }
  }

  formularioValido(): boolean {
    return !!this.vehiculoSeleccionadoId && !!this.rutaSeleccionadaId;
  }

  async iniciarRecorrido() {
    if (this.recorridoActivo()) {
      this.router.navigate(['/recorrido']);
      return;
    }

    if (!this.formularioValido()) return;
    const cfg = this.config();
    if (!cfg) return;

    this.iniciando.set(true);

    // ── Validar que no haya recorrido activo ────────
    const hayActivo = await this.apiService.hayRecorridoActivo();
    if (hayActivo) {
      await this.mostrarToast('Ya tienes un recorrido en curso. Finalízalo primero.', 'warning');
      this.iniciando.set(false);
      return;
    }

    // ── Llamar a la API ─────────────────────────────
    const recorridoAPI = await this.apiService.iniciarRecorrido(cfg.ruta_id, cfg.vehiculo_id);

    if (!recorridoAPI) {
      await this.mostrarToast('No se pudo iniciar el recorrido. Verifica la conexión.', 'danger');
      this.iniciando.set(false);
      return;
    }

    // ── Guardar config y navegar ────────────────────
    await this.storage.guardarConfiguracion(cfg);

    await this.tracking.iniciarRecorrido({
      api_id:         recorridoAPI.id,
      ruta_id:        cfg.ruta_id,
      vehiculo_id:    cfg.vehiculo_id,
      nombre_ruta:    cfg.nombre_ruta,
      placa_vehiculo: cfg.placa_vehiculo,
      marca_vehiculo: cfg.marca_vehiculo,
      hora_inicio:    Date.now(),
      estado:         'ACTIVO',
      distancia_total: 0,
      nombre_conductor: this.nombreConductor()
    });

    this.iniciando.set(false);
    this.router.navigate(['/recorrido']);
  }

  irHistorial() {
    this.router.navigate(['/historial']);
  }

  irGaleria() {
    this.router.navigate(['/galeria']);
  }

  continuarRecorrido() {
    this.router.navigate(['/recorrido']);
  }

  async cerrarSesion() {
    await this.auth.cerrarSesion();
    this.router.navigate(['/login']);
  }
  private async mostrarToast(msg: string, color: string) {
    const t = await this.toast.create({ message: msg, duration: 3000, color, position: 'top' });
    await t.present();
  }
}
