import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent, IonButton, IonIcon, IonSpinner, IonCheckbox, ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline, carSportOutline, locationOutline, eyeOffOutline, eyeOutline,
  lockClosedOutline, mailOutline, personOutline
} from 'ionicons/icons';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, IonContent, IonButton, IonIcon, IonSpinner, IonCheckbox],
  template: `
    <ion-content [fullscreen]="true">
      <div class="page">

        <!-- Barra superior -->
        <div class="top-bar">
          <ion-icon name="car-sport-outline"></ion-icon>
          <ion-icon name="location-outline" class="pin"></ion-icon>
          <span>TrazaMóvil</span>
        </div>

        <div class="content">
          <h1>¡Bienvenido!</h1>
          <p class="subtitle">Inicia sesión para continuar</p>

          <!-- Tarjeta ilustrativa -->
          <div class="ilustracion">
            <ion-icon name="car-sport-outline"></ion-icon>
          </div>

          <!-- Formulario -->
          <div class="input-group">
            <div class="input-wrap">
              <ion-icon name="person-outline"></ion-icon>
              <input
                type="text"
                [(ngModel)]="usuario"
                placeholder="Usuario"
                [class.error]="errorVisible()"
              />
            </div>
          </div>

          <div class="input-group">
            <div class="input-wrap">
              <ion-icon name="lock-closed-outline"></ion-icon>
              <input
                [type]="mostrarPassword() ? 'text' : 'password'"
                [(ngModel)]="password"
                placeholder="Contraseña"
                [class.error]="errorVisible()"
                (keyup.enter)="login()"
              />
              <ion-icon
                [name]="mostrarPassword() ? 'eye-off-outline' : 'eye-outline'"
                class="toggle-pass"
                (click)="mostrarPassword.set(!mostrarPassword())"
              ></ion-icon>
            </div>
          </div>

          <label class="recordar">
            <ion-checkbox [(ngModel)]="recordarSesion" name="recordar"></ion-checkbox>
            Recordar sesión
          </label>

          <div class="olvido">
            <a (click)="irRecuperar()">¿Olvidaste tu contraseña?</a>
          </div>

          @if (errorVisible()) {
            <div class="error-msg">
              <ion-icon name="alert-circle-outline"></ion-icon>
              Usuario o contraseña incorrectos
            </div>
          }

          <ion-button expand="block" class="btn-cta" (click)="login()" [disabled]="cargando()">
            @if (cargando()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              Iniciar Sesión
            }
          </ion-button>

          <p class="sin-cuenta">¿No tienes una cuenta?</p>
          <button class="btn-outline" (click)="irRegistro()">Registrarse</button>

          <div class="credenciales-hint">
            <small>Demo: conductor01 / 1234 &nbsp;|&nbsp; ciudadano01 / 1234</small>
          </div>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    ion-content { --background: #ffffff; }

    .page { min-height: 100%; display: flex; flex-direction: column; }

    .top-bar {
      background: var(--brand-navy);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 20px 16px;
      font-size: 18px;
      font-weight: 600;
      ion-icon { font-size: 22px; }
      .pin { color: var(--brand-green-soft); font-size: 18px; }
    }

    .content { flex: 1; padding: 24px 22px 32px; }

    h1 {
      text-align: center;
      font-size: 24px;
      font-weight: 700;
      color: var(--brand-navy);
      margin: 4px 0 2px;
    }
    .subtitle {
      text-align: center;
      font-size: 13px;
      color: #757575;
      margin: 0 0 20px;
    }

    .ilustracion {
      height: 150px;
      border-radius: var(--brand-radius);
      background: linear-gradient(135deg, #e3f2fd, #e8f5e9);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 22px;
      ion-icon { font-size: 72px; color: var(--brand-navy); opacity: 0.85; }
    }

    .input-group { margin-bottom: 12px; }
    .input-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      border: 1.5px solid #e0e0e0;
      border-radius: var(--brand-radius-sm);
      padding: 0 14px;
      height: 48px;
      background: white;
      &:focus-within { border-color: var(--brand-green); }
      ion-icon { color: #9e9e9e; font-size: 18px; min-width: 18px; }
      input {
        flex: 1; border: none; outline: none; background: transparent;
        font-size: 14px; color: var(--brand-ink);
        &.error { color: #d32f2f; }
        &::placeholder { color: #bdbdbd; }
      }
      .toggle-pass { cursor: pointer; }
    }

    .recordar {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--brand-ink);
      margin: 10px 0 6px;
      ion-checkbox { --size: 18px; --checkbox-background-checked: var(--brand-green); }
    }

    .olvido {
      text-align: center;
      margin-bottom: 14px;
      a { color: var(--brand-green); font-size: 13px; font-weight: 600; cursor: pointer; }
    }

    .error-msg {
      display: flex; align-items: center; gap: 6px;
      color: #d32f2f; font-size: 13px; margin-bottom: 10px;
      ion-icon { font-size: 16px; }
    }

    .btn-cta {
      --background: var(--brand-green);
      --background-activated: var(--brand-green-dark);
      --border-radius: var(--brand-radius-sm);
      --padding-top: 14px;
      --padding-bottom: 14px;
      font-size: 15px;
      font-weight: 600;
      margin-top: 4px;
    }

    .sin-cuenta {
      text-align: center;
      font-size: 13px;
      color: #757575;
      margin: 16px 0 8px;
    }

    .btn-outline {
      display: block;
      width: 100%;
      height: 48px;
      border-radius: var(--brand-radius-sm);
      border: 2px solid var(--brand-green);
      background: transparent;
      color: var(--brand-green);
      font-size: 14px;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
    }

    .credenciales-hint {
      text-align: center;
      margin-top: 16px;
      small { color: #bdbdbd; font-size: 12px; }
    }
  `]
})
export class LoginPage {
  usuario = '';
  password = '';
  recordarSesion = true;
  cargando = signal(false);
  errorVisible = signal(false);
  mostrarPassword = signal(false);

  constructor(
    private router: Router,
    private toast: ToastController,
    private auth: AuthService
  ) {
    addIcons({
      alertCircleOutline, carSportOutline, locationOutline, mailOutline,
      personOutline, lockClosedOutline, eyeOutline, eyeOffOutline
    });
  }

  async login() {
    if (!this.usuario || !this.password) {
      this.errorVisible.set(true);
      return;
    }
    this.cargando.set(true);
    this.errorVisible.set(false);

    await new Promise(r => setTimeout(r, 800)); // simular validación

    const user = await this.auth.validar(this.usuario, this.password);
    this.cargando.set(false);

    if (!user) {
      this.errorVisible.set(true);
      return;
    }

    if (user.tipo === 'CONDUCTOR') {
      this.router.navigate(['/configuracion']);
    } else {
      this.router.navigate(['/portal-ciudadano']);
    }
  }

  irRegistro() {
    this.router.navigate(['/registro']);
  }

  irRecuperar() {
    this.router.navigate(['/recuperar-password']);
  }
}
