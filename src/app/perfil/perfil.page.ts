import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonIcon, IonButton
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { personCircleOutline, idCardOutline, logOutOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { AuthService } from '../core/services/auth.service';
import { Usuario } from '../core/models/models';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [IonContent, IonHeader, IonToolbar, IonTitle, IonIcon, IonButton],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Mi Perfil</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="perfil-header">
        <ion-icon name="person-circle-outline"></ion-icon>
        <h2>{{ usuario()?.nombre ?? usuario()?.usuario ?? 'Usuario' }}</h2>
        <span class="rol-badge">
          <ion-icon name="shield-checkmark-outline"></ion-icon>
          {{ usuario()?.tipo === 'CONDUCTOR' ? 'Conductor' : 'Ciudadano' }}
        </span>
      </div>

      <div class="info-card">
        <div class="info-row">
          <ion-icon name="id-card-outline"></ion-icon>
          <div>
            <span class="label">Usuario</span>
            <span class="value">{{ usuario()?.usuario ?? '—' }}</span>
          </div>
        </div>
      </div>

      <ion-button expand="block" color="danger" fill="outline" class="btn-salir" (click)="cerrarSesion()">
        <ion-icon name="log-out-outline" slot="start"></ion-icon>
        Cerrar sesión
      </ion-button>
    </ion-content>
  `,
  styles: [`
    ion-content { --background: #F1F3F4; }

    .perfil-header {
      background: var(--brand-navy, #0D47A1);
      color: white;
      text-align: center;
      padding: 32px 20px 28px;
      border-radius: 0 0 24px 24px;
      ion-icon { font-size: 72px; opacity: 0.9; }
      h2 { margin: 8px 0 6px; font-size: 20px; font-weight: 700; }
    }

    .rol-badge {
      display: inline-flex; align-items: center; gap: 6px;
      background: rgba(255,255,255,0.15);
      padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;
      ion-icon { font-size: 14px; }
    }

    .info-card {
      background: white; margin: 20px 16px; border-radius: 16px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.06); overflow: hidden;
    }

    .info-row {
      display: flex; align-items: center; gap: 14px; padding: 16px;
      ion-icon { font-size: 20px; color: var(--brand-navy, #0D47A1); }
      .label { display: block; font-size: 11px; color: #888; text-transform: uppercase; }
      .value { display: block; font-size: 14px; font-weight: 600; color: #222; margin-top: 2px; }
    }

    .btn-salir { margin: 24px 16px; --border-radius: 12px; }
  `]
})
export class PerfilPage implements OnInit {
  usuario = signal<Usuario | null>(null);

  constructor(private auth: AuthService, private router: Router) {
    addIcons({ personCircleOutline, idCardOutline, logOutOutline, shieldCheckmarkOutline });
  }

  async ngOnInit() {
    const u = await this.auth.obtenerUsuarioActual();
    if (!u) { this.router.navigate(['/login']); return; }
    this.usuario.set(u);
  }

  async cerrarSesion() {
    await this.auth.cerrarSesion();
    this.router.navigate(['/login']);
  }
}