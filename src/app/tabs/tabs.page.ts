import { Component } from '@angular/core';
import {
  IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  homeOutline, navigateOutline, cameraOutline, timeOutline, personOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="configuracion" href="/configuracion">
          <ion-icon name="home-outline"></ion-icon>
          <ion-label>Inicio</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="recorrido" href="/recorrido">
          <ion-icon name="navigate-outline"></ion-icon>
          <ion-label>Recorrido</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="galeria" href="/galeria">
          <ion-icon name="camera-outline"></ion-icon>
          <ion-label>Evidencias</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="historial" href="/historial">
          <ion-icon name="time-outline"></ion-icon>
          <ion-label>Historial</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="perfil" href="/perfil">
          <ion-icon name="person-outline"></ion-icon>
          <ion-label>Perfil</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
  styles: [`
    ion-tab-bar {
      --background: #ffffff;
      border-top: 1px solid #eef0f2;
    }
    ion-tab-button {
      --color: #9e9e9e;
      --color-selected: var(--brand-navy, #0D47A1);
      font-size: 10px;
    }
  `]
})
export class TabsPage {
  constructor() {
    addIcons({ homeOutline, navigateOutline, cameraOutline, timeOutline, personOutline });
  }
}