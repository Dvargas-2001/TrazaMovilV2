import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent, IonButton, IonIcon, IonSpinner, ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  keyOutline, personOutline, lockClosedOutline,
  eyeOffOutline, eyeOutline, arrowBackOutline, alertCircleOutline
} from 'ionicons/icons';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-recuperar-password',
  standalone: true,
  imports: [FormsModule, IonContent, IonButton, IonIcon, IonSpinner],
  template: `
    <ion-content>
      <div class="login-container">
        <div class="login-header">
          <div class="logo-circle">
            <ion-icon name="key-outline" style="font-size:40px;color:#00c853"></ion-icon>
          </div>
          <h1>Recuperar<span> Contraseña</span></h1>
          <p>Ingresa tu usuario y define una nueva contraseña</p>
        </div>

        <div class="login-card">
          <ion-button fill="clear" size="small" class="btn-volver" (click)="volver()">
            <ion-icon name="arrow-back-outline" slot="start"></ion-icon>
            Volver al inicio de sesión
          </ion-button>

          <h2>Restablecer contraseña</h2>

          <div class="input-group">
            <label>Usuario</label>
            <div class="input-wrap">
              <ion-icon name="person-outline"></ion-icon>
              <input type="text" [(ngModel)]="usuario" placeholder="conductor01" />
            </div>
          </div>

          <div class="input-group">
            <label>Nueva contraseña</label>
            <div class="input-wrap">
              <ion-icon name="lock-closed-outline"></ion-icon>
              <input
                [type]="mostrarPassword() ? 'text' : 'password'"
                [(ngModel)]="nuevaPassword"
                placeholder="........."
              />
              <ion-icon
                [name]="mostrarPassword() ? 'eye-off-outline' : 'eye-outline'"
                class="toggle-pass"
                (click)="mostrarPassword.set(!mostrarPassword())"
              ></ion-icon>
            </div>
          </div>

          <div class="input-group">
            <label>Confirmar nueva contraseña</label>
            <div class="input-wrap">
              <ion-icon name="lock-closed-outline"></ion-icon>
              <input
                [type]="mostrarPassword() ? 'text' : 'password'"
                [(ngModel)]="confirmarPassword"
                placeholder="........."
                (keyup.enter)="restablecer()"
              />
            </div>
          </div>

          @if (errorMsg()) {
            <div class="error-msg">
              <ion-icon name="alert-circle-outline"></ion-icon>
              {{ errorMsg() }}
            </div>
          }

          <ion-button
            expand="block"
            class="btn-login"
            (click)="restablecer()"
            [disabled]="cargando()"
          >
            @if (cargando()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              <ion-icon name="key-outline" slot="start"></ion-icon>
              Restablecer contraseña
            }
          </ion-button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    ion-content { --background: linear-gradient(135deg, #0d1b6e 0%, #1a237e 50%, #0d47a1 100%); }
    .login-container {
      min-height: 100vh; display: flex; flex-direction: column;
      align-items: center; justify-content: center; padding: 24px 20px;
    }
    .login-header {
      text-align: center; margin-bottom: 24px;
      .logo-circle {
        width: 76px; height: 76px; background: rgba(255,255,255,0.1);
        border-radius: 50%; display: flex; align-items: center; justify-content: center;
        margin: 0 auto 14px; border: 2px solid rgba(0,200,83,0.5);
      }
      h1 {
        font-size: 24px; font-weight: 800; color: white; margin: 0;
        span { color: #00c853; }
      }
      p { color: rgba(255,255,255,0.7); font-size: 13px; margin: 6px 0 0; }
    }
    .login-card {
      background: white; border-radius: 20px; padding: 24px;
      width: 100%; max-width: 380px; box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      h2 { font-size: 18px; font-weight: 700; color: #1a237e; margin: 4px 0 18px; }
    }
    .btn-volver { --color: #1a237e; margin: -8px 0 4px -8px; font-size: 13px; }
    .input-group {
      margin-bottom: 14px;
      label {
        display: block; font-size: 11px; font-weight: 600; color: #555;
        text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;
      }
    }
    .input-wrap {
      display: flex; align-items: center; border: 1.5px solid #e0e0e0;
      border-radius: 10px; padding: 0 12px; background: #f8f9ff;
      &:focus-within { border-color: #1a237e; background: white; }
      ion-icon { color: #888; font-size: 18px; min-width: 18px; }
      input {
        flex: 1; border: none; background: transparent; padding: 11px 10px;
        font-size: 14px; outline: none; color: #222;
        &::placeholder { color: #bbb; }
      }
      .toggle-pass { cursor: pointer; color: #888; }
    }
    .error-msg {
      display: flex; align-items: center; gap: 6px; color: #d50000;
      font-size: 13px; margin-bottom: 12px;
      ion-icon { font-size: 16px; }
    }
    .btn-login {
      --background: #1a237e; --background-activated: #0d1b6e; --border-radius: 10px;
      --padding-top: 14px; --padding-bottom: 14px; font-size: 15px; font-weight: 600; margin-top: 6px;
    }
  `]
})
export class RecuperarPasswordPage {
  usuario = '';
  nuevaPassword = '';
  confirmarPassword = '';
  cargando = signal(false);
  errorMsg = signal('');
  mostrarPassword = signal(false);

  constructor(
    private router: Router,
    private toast: ToastController,
    private auth: AuthService
  ) {
    addIcons({
      keyOutline, personOutline, lockClosedOutline,
      eyeOffOutline, eyeOutline, arrowBackOutline, alertCircleOutline
    });
  }

  async restablecer() {
    this.errorMsg.set('');

    if (!this.usuario) {
      this.errorMsg.set('Ingresa tu usuario.');
      return;
    }
    if (this.nuevaPassword !== this.confirmarPassword) {
      this.errorMsg.set('Las contraseñas no coinciden.');
      return;
    }
    if (this.nuevaPassword.length < 4) {
      this.errorMsg.set('La contraseña debe tener al menos 4 caracteres.');
      return;
    }

    this.cargando.set(true);
    const resultado = await this.auth.recuperarPassword(this.usuario, this.nuevaPassword);
    this.cargando.set(false);

    if (!resultado.ok) {
      this.errorMsg.set(resultado.mensaje);
      return;
    }

    const t = await this.toast.create({ message: resultado.mensaje, duration: 2500, color: 'success', position: 'top' });
    await t.present();
    this.router.navigate(['/login']);
  }

  volver() {
    this.router.navigate(['/login']);
  }
}