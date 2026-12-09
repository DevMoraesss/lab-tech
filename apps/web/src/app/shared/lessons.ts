// Acesso às lições e trilhas de content/, o mesmo no build (prerender) e no navegador.
import lessonIndexJson from '@content/lessons/index.json';
import tracksJson from '@content/tracks.json';
import type { Lesson, LessonIndexEntry } from '@content/schema/lesson';
import type { Stage, Track, TracksContent } from '@content/schema/tracks';

export const lessonIndex: LessonIndexEntry[] = lessonIndexJson;
const stages: Stage[] = (tracksJson as TracksContent).stages;

export interface TrackInfo {
  track: Track;
  stage: Stage;
}

/** Trilha pelo código, aceitando minúsculas (a URL usa /trilhas/log). */
export function findTrack(code: string): TrackInfo | null {
  const wanted = code.toUpperCase();
  for (const stage of stages) {
    const track = stage.tracks.find((item) => item.code === wanted);
    if (track) return { track, stage };
  }
  return null;
}

export const allTrackCodes: string[] = stages.flatMap((stage) => stage.tracks.map((track) => track.code));

/** Lições prontas de uma trilha, na ordem. */
export function lessonsOfTrack(code: string): LessonIndexEntry[] {
  return lessonIndex.filter((entry) => entry.trackCode === code).sort((a, b) => a.order - b.order);
}

export function findLessonEntry(id: string): LessonIndexEntry | null {
  return lessonIndex.find((entry) => entry.id === id) ?? null;
}

/**
 * Abre o JSON de uma lição. O esbuild transforma o caminho com ${id} em "lessons/*.json" e gera um arquivo
 * separado por lição: a página só baixa a lição aberta. O id é conferido no índice antes, então nenhum
 * caminho vindo da URL chega ao import.
 */
export async function loadLesson(id: string): Promise<Lesson | null> {
  if (!findLessonEntry(id)) return null;
  const module = await import(`../../../../../content/lessons/${id}.json`);
  return module.default as Lesson;
}
