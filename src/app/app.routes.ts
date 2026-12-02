import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'top' },
  {
    path: 'top',
    title: 'Top licitaciones',
    loadComponent: () => import('./features/top/top-page').then((m) => m.TopPage),
  },
  {
    path: 'empresas',
    title: 'Mis empresas',
    loadComponent: () => import('./features/empresas/empresas-page').then((m) => m.EmpresasPage),
  },
  {
    path: 'riesgo',
    title: 'Radar de riesgo',
    loadComponent: () => import('./features/riesgo/riesgo-page').then((m) => m.RiesgoPage),
  },
  {
    path: 'participaciones',
    title: 'Participaciones',
    loadComponent: () =>
      import('./features/participaciones/participaciones-page').then((m) => m.ParticipacionesPage),
  },
  {
    path: 'alertas',
    title: 'Alertas',
    loadComponent: () => import('./features/alertas/alertas-page').then((m) => m.AlertasPage),
  },
  {
    path: 'mapa',
    title: 'Mapa de organismos',
    loadComponent: () => import('./features/mapa/mapa-page').then((m) => m.MapaPage),
  },
  {
    path: 'bases',
    title: 'Bases PDF',
    loadComponent: () => import('./features/bases/bases-page').then((m) => m.BasesPage),
  },
  {
    path: 'historica',
    title: 'Inteligencia histórica',
    loadComponent: () => import('./features/historica/historica-page').then((m) => m.HistoricaPage),
  },
  {
    path: 'compra-agil',
    title: 'Compra Ágil',
    loadComponent: () =>
      import('./features/compra-agil/compra-agil-page').then((m) => m.CompraAgilPage),
  },
  { path: '**', redirectTo: 'top' },
];
