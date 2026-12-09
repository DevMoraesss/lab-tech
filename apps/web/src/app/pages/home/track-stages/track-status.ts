import type { Track } from '@content/schema/tracks';

export interface TrackStatus {
  label: string;       // texto do selo no canto do card
  open: boolean;       // true = já tem algo para estudar
  link: string | null; // para onde o card leva (null = card sem link)
}

// Regra dos selos do Início, tirada só dos dados do tracks.json.
// As rotas /trilhas/:code chegam na Fase 2; até lá caem na página "não encontrada".
export function trackStatus(track: Track): TrackStatus {
  const count = track.lessons.length;

  if (track.route) {
    return { label: 'aberta', open: true, link: track.route };
  }
  if (count === 0) {
    return { label: 'em breve', open: false, link: null };
  }

  const link = `/trilhas/${track.code.toLowerCase()}`;
  const lessons = count === 1 ? '1 lição' : `${count} lições`;

  if (track.complete) {
    return { label: `trilha completa · ${lessons}`, open: true, link };
  }
  if (count === 1) {
    return { label: 'lição 1 aberta', open: true, link };
  }
  return { label: `${lessons} abertas`, open: true, link };
}
