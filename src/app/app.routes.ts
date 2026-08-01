import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./login/login.page').then(m => m.LoginPage)
  },
  {
    path: 'registro',
    loadComponent: () => import('./registro/registro.page').then(m => m.RegistroPage)
  },
  {
    path: 'recuperar-password',
    loadComponent: () => import('./recuperar-password/recuperar-password.page').then(m => m.RecuperarPasswordPage)
  },
  {
    path: '',
    loadComponent: () => import('./tabs/tabs.page').then(m => m.TabsPage),
    children: [
      {
        path: 'configuracion',
        loadComponent: () => import('./configuracion/configuracion.page').then(m => m.ConfiguracionPage)
      },
      {
        path: 'recorrido',
        loadComponent: () => import('./recorrido/recorrido.page').then(m => m.RecorridoPage)
      },
      {
        path: 'galeria',
        loadComponent: () => import('./galeria/galeria.page').then(m => m.GaleriaPage)
      },
      {
        path: 'historial',
        loadComponent: () => import('./historial/historial.page').then(m => m.HistorialPage)
      },
      {
        path: 'perfil',
        loadComponent: () => import('./perfil/perfil.page').then(m => m.PerfilPage)
      }
    ]
  },
  {
    path: 'portal-ciudadano',
    loadComponent: () => import('./ciudadano/portal-ciudadano.page').then(m => m.PortalCiudadanoPage)
  },
  {
    path: 'portal-ciudadano/:id',
    loadComponent: () => import('./ciudadano/detalle-recorrido.page').then(m => m.DetalleRecorridoPage)
  }
];