import type { Track } from '@content/schema/tracks';
import { trackStatus } from './track-status';

const track = (extra: Partial<Track>): Track => ({
  code: 'LOG',
  title: 'Lógica de programação',
  description: '',
  color: null,
  lessons: [],
  ...extra,
});

describe('trackStatus', () => {
  it('trilha sem lições fica "em breve" e sem link', () => {
    expect(trackStatus(track({ code: 'CLI' }))).toEqual({ label: 'em breve', open: false, link: null });
  });

  it('trilha com tela própria fica "aberta" e leva para a tela', () => {
    expect(trackStatus(track({ code: 'ENV', route: '/ambiente' }))).toEqual({
      label: 'aberta',
      open: true,
      link: '/ambiente',
    });
  });

  it('trilha com 1 lição mostra "lição 1 aberta"', () => {
    expect(trackStatus(track({ code: 'FUN', lessons: ['fundamentos-01'] }))).toEqual({
      label: 'lição 1 aberta',
      open: true,
      link: '/trilhas/fun',
    });
  });

  it('trilha completa mostra o total de lições', () => {
    const lessons = ['logica-01', 'logica-02', 'logica-03', 'logica-04', 'logica-05', 'logica-06', 'logica-07', 'logica-08'];
    expect(trackStatus(track({ lessons, complete: true })).label).toBe('trilha completa · 8 lições');
  });

  it('trilha com várias lições, ainda incompleta, conta as abertas', () => {
    expect(trackStatus(track({ lessons: ['logica-01', 'logica-02'] })).label).toBe('2 lições abertas');
  });
});
