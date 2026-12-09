import type { Scene, Step } from '@content/schema/lesson';
import { TestBed } from '@angular/core/testing';
import { PacketAnimator, packetProgress } from './packet-animator';
import { pointAlongPath, sceneLines, scenePacket, wrapText } from './scene-geometry';

// Caminho com dois trechos de tamanhos diferentes: 300 para a direita e depois 100 para baixo (total 400).
const path = [
  { x: 0, y: 0 },
  { x: 300, y: 0 },
  { x: 300, y: 100 },
];

const scene: Scene = {
  width: 680,
  height: 430,
  nodes: [
    { id: 'a', name: 'A', x: 0, y: 100, height: 20, colors: { top: '#ffffff', left: '#ffffff', right: '#ffffff' } },
    { id: 'b', name: 'B', x: 300, y: 100, height: 20, colors: { top: '#ffffff', left: '#ffffff', right: '#ffffff' } },
    { id: 'c', name: 'C', x: 300, y: 200, height: 20, colors: { top: '#ffffff', left: '#ffffff', right: '#ffffff' } },
  ],
  links: [
    ['a', 'b'],
    ['b', 'c'],
    ['a', 'c'],
  ],
};

const step = (fields: Partial<Step>): Step =>
  ({ path: [], focus: [], kind: null, bubble: null, ...fields }) as Step;

describe('posição do pacote', () => {
  it('começa no primeiro nó (t = 0)', () => {
    expect(pointAlongPath(path, 0)).toEqual({ x: 0, y: 0 });
  });

  it('na metade do tempo está na metade da distância, não no meio dos nós (t = 0,5)', () => {
    // metade de 400 = 200, ainda no primeiro trecho
    expect(pointAlongPath(path, 0.5)).toEqual({ x: 200, y: 0 });
  });

  it('termina no último nó (t = 1)', () => {
    expect(pointAlongPath(path, 1)).toEqual({ x: 300, y: 100 });
  });

  it('desenha o pacote 13 acima do centro do bloco, com a cor do passo', () => {
    expect(scenePacket(scene, step({ path: ['a', 'b'], kind: 'res' }), 0)).toEqual({ x: 0, y: 87, kind: 'res' });
    expect(scenePacket(scene, step({ focus: ['a'] }), 0)).toBeNull();
  });
});

describe('tempo da animação', () => {
  it('anda 2,4 s, espera 0,8 s no destino e recomeça', () => {
    expect(packetProgress(0)).toBe(0);
    expect(packetProgress(1200)).toBe(0.5);
    expect(packetProgress(2400)).toBe(1);
    expect(packetProgress(3000)).toBe(1);
    expect(packetProgress(3200 + 600)).toBe(0.25);
  });

  it('o relógio soma o tempo entre os quadros', () => {
    const animator = TestBed.configureTestingModule({ providers: [PacketAnimator] }).inject(PacketAnimator);
    animator.tick(1000);
    animator.tick(2200);
    expect(animator.progress()).toBe(0.5);
    animator.tick(3400);
    expect(animator.progress()).toBe(1);
  });
});

describe('linhas da cena', () => {
  it('pinta só os trechos do caminho, na cor do pacote', () => {
    const states = sceneLines(scene, step({ path: ['a', 'b', 'c'], kind: 'req' })).map((line) => line.state);
    expect(states).toEqual(['req', 'req', 'off']);
  });

  it('sem pacote e com vários nós em foco, liga tudo em preto', () => {
    const states = sceneLines(scene, step({ focus: ['a', 'b'] })).map((line) => line.state);
    expect(states).toEqual(['all', 'all', 'all']);
  });
});

describe('texto do balão', () => {
  it('quebra em linhas sem cortar palavras', () => {
    expect(wrapText('se idade >= 12 vier primeiro, o idoso paga inteira', 23)).toEqual([
      'se idade >= 12 vier',
      'primeiro, o idoso paga',
      'inteira',
    ]);
  });
});
