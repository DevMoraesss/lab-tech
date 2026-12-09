import type { ResolveFn } from '@angular/router';
import type { Lesson } from '@content/schema/lesson';
import { findLessonEntry, findTrack, loadLesson } from './lessons';

const NOT_FOUND_TITLE = 'Página não encontrada · Lab Tech';

/** Abre o JSON da lição antes de mostrar a página (no build e no navegador). Id desconhecido = null. */
export const lessonResolver: ResolveFn<Lesson | null> = (route) => loadLesson(route.paramMap.get('id') ?? '');

export const lessonTitle: ResolveFn<string> = (route) => {
  const entry = findLessonEntry(route.paramMap.get('id') ?? '');
  return entry ? `${entry.title} · Lab Tech` : NOT_FOUND_TITLE;
};

export const trackTitle: ResolveFn<string> = (route) => {
  const info = findTrack(route.paramMap.get('code') ?? '');
  return info ? `${info.track.title} · Lab Tech` : NOT_FOUND_TITLE;
};
