import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent, IonButton, IonIcon, IonSpinner, ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  personAddOutline, personOutline, lockClosedOutline, idCardOutline,
  eyeOffOutline, eyeOutline, arrowBackOutline, alertCircleOutline,
  carOutline, eyeOutline as eyeOutlineCiudadano
} from 'ionicons/icons';
import { AuthService } from '../core/services/auth.service';
import { TipoUsuario } from '../core/models/models';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [FormsModule, IonContent, IonButton, IonIcon, IonSpinner],
  template: `
    <ion-content>
      <div class="login-container">
        <div class="login-header">
          <div class="logo-circle">
            <ion-icon name="person-add-outline" style="font-size:40px;color:#00c853"></ion-icon>
          </div>
          <h1>Crear Cuenta</h1>
          <p>Regístrate para usar TrazaMóvil</p>
        </div>

        <div class="login-card">
          <ion-button fill="clear" size="small" class="btn-volver" (click)="volver()">
            <ion-icon name="arrow-back-outline" slot="start"></ion-icon>
            Volver al inicio de sesión
          </ion-button>

          <h2>Registro</h2>

          <div class="input-group">
            <label>Tipo de usuario</label>
            <div class="rol-selector">
              <label class="rol-opcion" [class.activo]="tipoUsuario === 'CONDUCTOR'">
                <input type="radio" name="tipoUsuario" value="CONDUCTOR" [(ngModel)]="tipoUsuario" />
                <ion-icon name="car-outline"></ion-icon>
                <span>Conductor</span>
              </label>
              <label class="rol-opcion" [class.activo]="tipoUsuario === 'CIUDADANO'">
                <input type="radio" name="tipoUsuario" value="CIUDADANO" [(ngModel)]="tipoUsuario" />
                <ion-icon name="eye-outline"></ion-icon>
                <span>Ciudadano</span>
              </label>
            </div>
          </div>

          <div class="input-group">
            <label>Nombre completo</label>
            <div class="input-wrap">
              <ion-icon name="id-card-outline"></ion-icon>
              <input type="text" [(ngModel)]="nombre" placeholder="Juan Pérez" />
            </div>
          </div>

          <div class="input-group">
            <label>Usuario</label>
            <div class="input-wrap">
              <ion-icon name="person-outline"></ion-icon>
              <input type="text" [(ngModel)]="usuario" placeholder="Usuario" />
            </div>
          </div>

          <div class="input-group">
            <label>Contraseña</label>
            <div class="input-wrap">
              <ion-icon name="lock-closed-outline"></ion-icon>
              <input
                [type]="mostrarPassword() ? 'text' : 'password'"
                [(ngModel)]="password"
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
            <label>Confirmar contraseña</label>
            <div class="input-wrap">
              <ion-icon name="lock-closed-outline"></ion-icon>
              <input
                [type]="mostrarPassword() ? 'text' : 'password'"
                [(ngModel)]="confirmarPassword"
                placeholder="........."
                (keyup.enter)="registrar()"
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
            (click)="registrar()"
            [disabled]="cargando()"
          >
            @if (cargando()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              <ion-icon name="person-add-outline" slot="start"></ion-icon>
              Crear cuenta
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
        font-size: 26px; font-weight: 800; color: white; margin: 0;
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
    .rol-selector {
      display: flex; gap: 10px;
    }
    .rol-opcion {
      flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px;
      border: 1.5px solid #e0e0e0; border-radius: 10px; padding: 10px 8px;
      cursor: pointer; background: #f8f9ff; transition: all 0.15s ease;
      input[type="radio"] { position: absolute; opacity: 0; width: 0; height: 0; }
      ion-icon { font-size: 22px; color: #888; }
      span { font-size: 12px; font-weight: 600; color: #555; }
      &.activo {
        border-color: #1a237e; background: #eef0ff;
        ion-icon { color: #1a237e; }
        span { color: #1a237e; }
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
export class RegistroPage {
  nombre = '';
  usuario = '';
  password = '';
  confirmarPassword = '';
  tipoUsuario: TipoUsuario = 'CONDUCTOR';
  cargando = signal(false);
  errorMsg = signal('');
  mostrarPassword = signal(false);

  constructor(
    private router: Router,
    private toast: ToastController,
    private auth: AuthService
  ) {
    addIcons({
      personAddOutline, personOutline, lockClosedOutline, idCardOutline,
      eyeOffOutline, eyeOutline, arrowBackOutline, alertCircleOutline, carOutline
    });
  }

  async registrar() {
    this.errorMsg.set('');

    if (this.password !== this.confirmarPassword) {
      this.errorMsg.set('Las contraseñas no coinciden.');
      return;
    }
    if (this.password.length < 4) {
      this.errorMsg.set('La contraseña debe tener al menos 4 caracteres.');
      return;
    }

    this.cargando.set(true);
    const resultado = await this.auth.registrarUsuario(
      this.usuario, this.password, this.nombre, this.tipoUsuario
    );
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