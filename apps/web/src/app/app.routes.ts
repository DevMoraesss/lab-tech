import { Routes } from '@angular/router';
import { lessonResolver, lessonTitle, trackTitle } from './shared/route-resolvers';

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
    path: 'trilhas/:code',
    title: trackTitle,
    loadComponent: () => import('./pages/track/track-page').then((m) => m.TrackPage),
  },
  {
    path: 'licao/:id',
    title: lessonTitle,
    resolve: { lesson: lessonResolver },
    loadComponent: () => import('./pages/lesson/lesson-page').then((m) => m.LessonPage),
  },
  {
    path: 'provas',
    title: 'Provas · Lab Tech',
    loadComponent: () => import('./pages/reviews/reviews-page').then((m) => m.ReviewsPage),
  },
  {
    path: '**',
    title: 'Página não encontrada · Lab Tech',
    loadComponent: () => import('./pages/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
