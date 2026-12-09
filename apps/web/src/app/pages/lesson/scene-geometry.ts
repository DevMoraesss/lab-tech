// Geometria da cena isométrica da lição, igual à do canvas de design. São funções puras: recebem a cena e o
// passo e devolvem números prontos para o SVG (testadas em scene-geometry.spec.ts).
import type { Lesson, Scene, SceneNode, Step } from '@content/schema/lesson';

export interface Point {
  x: number;
  y: number;
}

const round = (value: number, digits = 2) => Number(value.toFixed(digits));
const points = (list: [number, number][]) => list.map(([x, y]) => `${round(x)},${round(y)}`).join(' ');

function nodeMap(scene: Scene): Map<string, SceneNode> {
  return new Map(scene.nodes.map((node) => [node.id, node]));
}

/** Nós em destaque no passo: os do caminho do pacote ou, sem caminho, os de `focus`. */
export function activeNodeIds(step: Step): Set<string> {
  return new Set(step.path.length > 0 ? step.path : step.focus);
}

// ---------- Plano ----------

// No canvas, o plano é um quadrado de 440 com cantos de 34, girado com rotateZ(45°) e depois rotateX(60°),
// que achata a altura pela metade. A mesma conta vira a matriz do SVG. A grade tem um quadrado a cada 32.
const PLANE_HALF = 220;
const PLANE_RADIUS = 34;
const GRID_STEP = 32;

export interface ScenePlane {
  transform: string;
  half: number;
  radius: number;
  shadowOffset: number;
  grid: { x1: number; y1: number; x2: number; y2: number }[];
}

export function scenePlane(scene: Scene): ScenePlane {
  const c = Math.SQRT1_2;
  const matrix = [c, c / 2, -c, c / 2].map((value) => round(value, 4));
  const grid: ScenePlane['grid'] = [];
  for (let u = -PLANE_HALF + GRID_STEP; u < PLANE_HALF; u += GRID_STEP) {
    const reach = gridReach(u);
    grid.push({ x1: u, y1: -reach, x2: u, y2: reach }, { x1: -reach, y1: u, x2: reach, y2: u });
  }
  return {
    transform: `matrix(${matrix.join(' ')} ${scene.width / 2} ${round(scene.height * 0.52)})`,
    half: PLANE_HALF,
    radius: PLANE_RADIUS,
    shadowOffset: 18,
    grid,
  };
}

// Até onde uma linha da grade vai sem passar dos cantos arredondados.
function gridReach(u: number): number {
  const straight = PLANE_HALF - PLANE_RADIUS;
  const intoCorner = Math.abs(u) - straight;
  return intoCorner <= 0 ? PLANE_HALF : round(straight + Math.sqrt(PLANE_RADIUS ** 2 - intoCorner ** 2));
}

// ---------- Blocos e rótulos ----------

// O canvas desenha o bloco num quadro de 120 de largura e o mostra com 100: o bloco sai nesta escala.
const BLOCK_SCALE = 100 / 120;
// Rótulo em JetBrains Mono 12px: cada letra ocupa 0,6 em (7,2). Folga de 9 + borda de 2 de cada lado.
const LABEL_CHAR = 7.2;
const LABEL_PAD = 11;
const LABEL_HEIGHT = 26;

export interface SceneBlock {
  id: string;
  name: string;
  colors: SceneNode['colors'];
  active: boolean;
  top: string;
  left: string;
  right: string;
  label: { x: number; y: number; width: number; height: number; textX: number; textY: number };
}

export function isoBlock(node: SceneNode, active: boolean): SceneBlock {
  const { x, y } = node;
  const halfWidth = 50 * BLOCK_SCALE;
  const halfDepth = 25 * BLOCK_SCALE;
  const side = node.height * BLOCK_SCALE;
  const labelWidth = [...node.name].length * LABEL_CHAR + 2 * LABEL_PAD;
  const labelTop = y + (35 + node.height) * BLOCK_SCALE + 4;
  return {
    id: node.id,
    name: node.name,
    colors: node.colors,
    active,
    top: points([[x, y - halfDepth], [x + halfWidth, y], [x, y + halfDepth], [x - halfWidth, y]]),
    left: points([[x - halfWidth, y], [x, y + halfDepth], [x, y + halfDepth + side], [x - halfWidth, y + side]]),
    right: points([[x, y + halfDepth], [x + halfWidth, y], [x + halfWidth, y + side], [x, y + halfDepth + side]]),
    label: {
      x: round(x - labelWidth / 2),
      y: round(labelTop),
      width: round(labelWidth),
      height: LABEL_HEIGHT,
      textX: x,
      textY: round(labelTop + LABEL_HEIGHT / 2),
    },
  };
}

/** Blocos de trás para a frente (menor y primeiro), para o da frente cobrir o de trás. */
export function sceneBlocks(scene: Scene, step: Step): SceneBlock[] {
  const active = activeNodeIds(step);
  return [...scene.nodes].sort((a, b) => a.y - b.y).map((node) => isoBlock(node, active.has(node.id)));
}

// ---------- Linhas ----------

// off = tracejada (fora do passo); req/res = no caminho do pacote, na cor dele;
// all = passo sem pacote com vários nós em destaque: tudo ligado, em preto.
export type LineState = 'off' | 'req' | 'res' | 'all';

export interface SceneLine {
  from: Point;
  to: Point;
  state: LineState;
}

export function sceneLines(scene: Scene, step: Step): SceneLine[] {
  const nodes = nodeMap(scene);
  const allOn = step.path.length === 0 && step.focus.length > 1;
  return scene.links.map(([a, b]) => {
    const onPath = step.path.some(
      (id, i) => i > 0 && ((step.path[i - 1] === a && id === b) || (step.path[i - 1] === b && id === a)),
    );
    const from = nodes.get(a)!;
    const to = nodes.get(b)!;
    const state: LineState = onPath ? (step.kind === 'res' ? 'res' : 'req') : allOn ? 'all' : 'off';
    return { from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, state };
  });
}

// ---------- Pacote ----------

// O pacote anda um pouco acima do centro do bloco, para parecer flutuar (docs/CONTEUDO.md).
export const PACKET_LIFT = 13;

/**
 * Ponto do caminho depois de andar a fração `t` (0 = início, 1 = fim) do comprimento total, com velocidade
 * constante: trechos mais longos levam mais tempo.
 */
export function pointAlongPath(path: Point[], t: number): Point {
  if (path.length < 2) return path[0] ?? { x: 0, y: 0 };
  const lengths = path.slice(1).map((point, i) => Math.hypot(point.x - path[i].x, point.y - path[i].y));
  let distance = Math.min(Math.max(t, 0), 1) * lengths.reduce((sum, length) => sum + length, 0);
  let i = 0;
  while (i < lengths.length - 1 && distance > lengths[i]) {
    distance -= lengths[i];
    i++;
  }
  const fraction = lengths[i] > 0 ? Math.min(distance / lengths[i], 1) : 0;
  return {
    x: path[i].x + (path[i + 1].x - path[i].x) * fraction,
    y: path[i].y + (path[i + 1].y - path[i].y) * fraction,
  };
}

export function scenePacket(scene: Scene, step: Step, progress: number): (Point & { kind: 'req' | 'res' }) | null {
  if (step.path.length < 2 || step.kind === null) return null;
  const nodes = nodeMap(scene);
  const point = pointAlongPath(step.path.map((id) => nodes.get(id)!), progress);
  return { x: round(point.x), y: round(point.y - PACKET_LIFT), kind: step.kind };
}

// ---------- Balão "dentro do pacote" ----------

export const BUBBLE_WIDTH = 220;
// Texto em 13px (7,8 por letra) numa largura útil de 184: cabem 23 letras por linha.
const BUBBLE_CHARS = 23;
const BUBBLE_LINE = 17;

/** Quebra o texto em linhas de no máximo `max` letras, sem cortar palavras (a não ser as maiores que a linha). */
export function wrapText(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    let rest = [...word];
    while (rest.length > max) {
      if (line) lines.push(line);
      line = '';
      lines.push(rest.slice(0, max).join(''));
      rest = rest.slice(max);
    }
    const piece = rest.join('');
    if (!piece) continue;
    if (!line) line = piece;
    else if ([...line].length + 1 + rest.length <= max) line += ` ${piece}`;
    else {
      lines.push(line);
      line = piece;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export interface SceneBubble {
  x: number;
  y: number;
  width: number;
  height: number;
  bg: string;
  textBox: { y: number; height: number };
  lines: { text: string; y: number }[];
}

export function sceneBubble(step: Step): SceneBubble | null {
  if (!step.bubble) return null;
  const lines = wrapText(step.bubble.text, BUBBLE_CHARS);
  const textBoxY = 28; // borda + folga + "DENTRO DO PACOTE" + espaço
  const textBoxHeight = lines.length * BUBBLE_LINE + 8;
  return {
    x: step.bubble.x,
    y: step.bubble.y,
    width: BUBBLE_WIDTH,
    height: textBoxY + textBoxHeight + 10,
    bg: step.bubble.bg,
    textBox: { y: textBoxY, height: textBoxHeight },
    lines: lines.map((text, i) => ({ text, y: textBoxY + 17 + i * BUBBLE_LINE })),
  };
}

// ---------- Texto para leitor de tela ----------

/** Descreve a cena do passo em palavras (o SVG é uma imagem para quem não enxerga). */
export function describeScene(lesson: Pick<Lesson, 'scene' | 'legend'>, step: Step): string {
  const nodes = nodeMap(lesson.scene);
  const name = (id: string) => nodes.get(id)?.name ?? id;
  const kindName: Record<'req' | 'res', string> = { req: lesson.legend.request, res: lesson.legend.response };
  const parts: string[] = [];
  if (step.path.length > 1 && step.kind) {
    parts.push(`O pacote (${kindName[step.kind]}) passa por ${step.path.map(name).join(', depois ')}.`);
  } else if (step.focus.length > 0) {
    parts.push(`Em destaque: ${step.focus.map(name).join(', ')}.`);
  }
  if (step.bubble) parts.push(`Dentro do pacote: ${step.bubble.text}.`);
  return parts.join(' ');
}
