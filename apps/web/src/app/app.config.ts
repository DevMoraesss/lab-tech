import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      // Ao trocar de página, volta para o topo; links com #âncora rolam até a seção.
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      // Parâmetros da URL e dados do resolver chegam direto nos input() das páginas (ex.: lesson, code).
      withComponentInputBinding(),
    ),
    provideClientHydration(),
  ],
};
