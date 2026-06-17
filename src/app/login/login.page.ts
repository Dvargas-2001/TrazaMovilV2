import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent, IonItem, IonInput, IonButton, IonIcon,
  IonSpinner, IonText, ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { personOutline, lockClosedOutline, logInOutline, eyeOutline, eyeOffOutline } from 'ionicons/icons';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, IonContent, IonItem, IonInput, IonButton, IonIcon, IonSpinner, IonText],
  template: `
    <ion-content>
      <div class="login-container">
        <!-- Logo / Header -->
        <div class="login-header">
          <div class="logo-circle">
            <ion-icon name="car-sport" style="font-size:48px;color:#00c853"></ion-icon>
          </div>
          <h1>TrazaMovil<span>V2</span></h1>
          <p>Gestión de Recorridos GPS</p>
        </div>

        <!-- Formulario -->
        <div class="login-card">
          <h2>Iniciar Sesión</h2>

          <div class="input-group">
            <label>Usuario</label>
            <div class="input-wrap">
              <ion-icon name="person-outline"></ion-icon>
              <input
                type="text"
                [(ngModel)]="usuario"
                placeholder="conductor01"
                [class.error]="errorVisible()"
              />
            </div>
          </div>

          <div class="input-group">
            <label>Contraseña</label>
            <div class="input-wrap">
              <ion-icon name="lock-closed-outline"></ion-icon>
              <input
                [type]="mostrarPassword() ? 'text' : 'password'"
                [(ngModel)]="password"
                placeholder="••••"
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

          @if (errorVisible()) {
            <div class="error-msg">
              <ion-icon name="alert-circle-outline"></ion-icon>
              Usuario o contraseña incorrectos
            </div>
          }

          <ion-button
            expand="block"
            class="btn-login"
            (click)="login()"
            [disabled]="cargando()"
          >
            @if (cargando()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              <ion-icon name="log-in-outline" slot="start"></ion-icon>
              Ingresar
            }
          </ion-button>

          <div class="credenciales-hint">
            <small>Demo: conductor01 / 1234</small>
          </div>
        </div>

        <div class="footer-text">
          Seminario de Actualización II • 2025
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    ion-content {
      --background: linear-gradient(135deg, #0d1b6e 0%, #1a237e 50%, #0d47a1 100%);
    }
    .login-container {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px 20px;
    }
    .login-header {
      text-align: center;
      margin-bottom: 32px;
      .logo-circle {
        width: 88px;
        height: 88px;
        background: rgba(255,255,255,0.1);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 16px;
        border: 2px solid rgba(0,200,83,0.5);
        backdrop-filter: blur(10px);
      }
      h1 {
        font-size: 32px;
        font-weight: 800;
        color: white;
        margin: 0;
        letter-spacing: -0.5px;
        span { color: #00c853; }
      }
      p {
        color: rgba(255,255,255,0.7);
        font-size: 14px;
        margin: 6px 0 0;
      }
    }
    .login-card {
      background: white;
      border-radius: 20px;
      padding: 28px 24px;
      width: 100%;
      max-width: 380px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      h2 {
        font-size: 20px;
        font-weight: 700;
        color: #1a237e;
        margin: 0 0 24px;
      }
    }
    .input-group {
      margin-bottom: 16px;
      label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: #555;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 6px;
      }
    }
    .input-wrap {
      display: flex;
      align-items: center;
      border: 1.5px solid #e0e0e0;
      border-radius: 10px;
      padding: 0 12px;
      background: #f8f9ff;
      transition: border-color 0.2s;
      &:focus-within { border-color: #1a237e; background: white; }
      ion-icon { color: #888; font-size: 18px; min-width: 18px; }
      input {
        flex: 1;
        border: none;
        background: transparent;
        padding: 12px 10px;
        font-size: 15px;
        outline: none;
        color: #222;
        &.error { color: #d50000; }
        &::placeholder { color: #bbb; }
      }
      .toggle-pass { cursor: pointer; color: #888; }
    }
    .error-msg {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #d50000;
      font-size: 13px;
      margin-bottom: 12px;
      ion-icon { font-size: 16px; }
    }
    .btn-login {
      --background: #1a237e;
      --background-activated: #0d1b6e;
      --border-radius: 10px;
      --padding-top: 14px;
      --padding-bottom: 14px;
      font-size: 16px;
      font-weight: 600;
      margin-top: 8px;
    }
    .credenciales-hint {
      text-align: center;
      margin-top: 12px;
      small { color: #aaa; font-size: 12px; }
    }
    .footer-text {
      color: rgba(255,255,255,0.5);
      font-size: 12px;
      margin-top: 24px;
      text-align: center;
    }
  `]
})
export class LoginPage {
  usuario = '';
  password = '';
  cargando = signal(false);
  errorVisible = signal(false);
  mostrarPassword = signal(false);

  constructor(private router: Router, private toast: ToastController) {
    addIcons({ personOutline, lockClosedOutline, logInOutline, eyeOutline, eyeOffOutline });
  }

  async login() {
    if (!this.usuario || !this.password) {
      this.errorVisible.set(true);
      return;
    }
    this.cargando.set(true);
    this.errorVisible.set(false);

    await new Promise(r => setTimeout(r, 800)); // simular validación

    if (this.usuario === 'conductor01' && this.password === '1234') {
      this.cargando.set(false);
      this.router.navigate(['/configuracion']);
    } else {
      this.cargando.set(false);
      this.errorVisible.set(true);
    }
  }
}
