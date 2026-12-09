import { ChangeDetectionStrategy, Component } from '@angular/core';

type Point = [number, number];

const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const points = (list: Point[]): string => list.map(([x, y]) => `${x},${y}`).join(' ');

// Cubo isométrico com a mesma geometria das lições (content/schema/lesson.ts):
// (x, y) é o centro da face de cima; a face de cima mede 120 x 70 e a lateral tem `height`.
function isoBlock(x: number, y: number, height: number, colors: { top: string; left: string; right: string }) {
  return {
    top: points([[x, y - 35], [x + 60, y], [x, y + 35], [x - 60, y]]),
    left: points([[x - 60, y], [x, y + 35], [x, y + 35 + height], [x - 60, y + height]]),
    right: points([[x, y + 35], [x + 60, y], [x + 60, y + height], [x, y + 35 + height]]),
    colors,
  };
}

// Plano em losango com grade de 8 x 8.
const T: Point = [340, 30];
const R: Point = [640, 205];
const B: Point = [340, 380];
const L: Point = [40, 205];

@Component({
  selector: 'app-hero-scene',
  templateUrl: './hero-scene.html',
  styleUrl: './hero-scene.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroScene {
  protected readonly plane = points([T, R, B, L]);

  protected readonly grid = Array.from({ length: 7 }, (_, i) => (i + 1) / 8).flatMap((t) => [
    [lerp(T, L, t), lerp(R, B, t)],
    [lerp(T, R, t), lerp(L, B, t)],
  ]);

  // Mesmas cores dos blocos lilás e verde das lições.
  protected readonly blocks = [
    isoBlock(200, 200, 40, { top: '#DCD3F3', left: '#B9ABE3', right: '#9A89D0' }),
    isoBlock(480, 150, 70, { top: '#D6EBC9', left: '#9FCB98', right: '#6FA872' }),
  ];
}
