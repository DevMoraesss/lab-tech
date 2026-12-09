import { RenderMode, ServerRoute } from '@angular/ssr';
import { allTrackCodes, lessonIndex } from './shared/lessons';

// Tudo vira HTML pronto no build. As rotas com parâmetro precisam da lista de valores:
// uma página por lição do índice e uma por trilha (as sem lições mostram "em breve").
export const serverRoutes: ServerRoute[] = [
  {
    path: 'licao/:id',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => lessonIndex.map((entry) => ({ id: entry.id })),
  },
  {
    path: 'trilhas/:code',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => allTrackCodes.map((code) => ({ code: code.toLowerCase() })),
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
