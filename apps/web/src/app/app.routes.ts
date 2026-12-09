import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Lab Tech: aprenda tecnologia do zero',
    loadComponent: () => import('./pages/home/home-page').then((m) => m.HomePage),
  },
  {
    path: 'metodo',
    title: 'Pense como dev · Lab Tech',
    loadComponent: () => import('./pages/method/method-page').then((m) => m.MethodPage),
  },
  {
    path: 'ambiente',
    title: 'Preparar o ambiente · Lab Tech',
    loadComponent: () => import('./pages/environment/environment-page').then((m) => m.EnvironmentPage),
  },
  {
    path: '**',
    title: 'Página não encontrada · Lab Tech',
    loadComponent: () => import('./pages/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
