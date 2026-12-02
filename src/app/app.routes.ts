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
    path: 'participaciones',
    title: 'Participaciones',
    loadComponent: () =>
      import('./features/participaciones/participaciones-page').then((m) => m.ParticipacionesPage),
  },
  {
    path: 'bases',
    title: 'Bases PDF',
    loadComponent: () => import('./features/bases/bases-page').then((m) => m.BasesPage),
  },
  {
    path: 'historial',
    title: 'Historial de compras',
    loadComponent: () => import('./features/historial/historial-page').then((m) => m.HistorialPage),
  },
  {
    path: 'compra-agil',
    title: 'Compra Ágil',
    loadComponent: () =>
      import('./features/compra-agil/compra-agil-page').then((m) => m.CompraAgilPage),
  },
  { path: '**', redirectTo: 'top' },
];
