import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import logica05 from '@content/lessons/logica-05.json';
import type { Lesson } from '@content/schema/lesson';
import { NOW } from '../../../shared/progress/progress-store';
import { LessonPlayer } from './lesson-player';

// O import de JSON vê os pares de scene.links como listas; o formato é garantido pelo content:check.
const lesson = logica05 as unknown as Lesson;

async function render(reducedMotion = false) {
  // Sem animação de verdade no teste: o relógio é testado à parte (scene-geometry.spec.ts).
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion, addEventListener: () => undefined }));
  TestBed.configureTestingModule({
    imports: [LessonPlayer],
    providers: [provideRouter([]), { provide: NOW, useValue: () => new Date(2026, 11, 9, 10) }],
  });
  const fixture = TestBed.createComponent(LessonPlayer);
  fixture.componentRef.setInput('lesson', lesson);
  fixture.componentRef.setInput('trackSize', 8);
  fixture.componentRef.setInput('trackLink', '/trilhas/log');
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const text = (selector: string) => page.querySelector(selector)?.textContent?.trim();
  const press = async (key: string, target: Element = document.body) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    await fixture.whenStable();
  };
  return { fixture, page, text, press };
}

describe('LessonPlayer', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('abre no passo 1, com o título da lição, as métricas e os 8 passos', async () => {
    const { page, text } = await render();
    expect(text('h1')).toBe('Decisões: como o programa escolhe um caminho?');
    expect(text('.explain h2')).toBe('Decidir: o programa escolhe um caminho');
    expect(page.querySelectorAll('.metric')).toHaveLength(4);
    expect(page.querySelectorAll('.stepper__btn')).toHaveLength(8);
    expect(page.querySelector('[aria-current="step"]')?.textContent).toContain('Decisão');
  });

  it('troca de passo pelo botão Próximo e pelas setas do teclado', async () => {
    const { fixture, page, text, press } = await render();
    (page.querySelector('.nav-btn--next') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(text('.explain h2')).toBe('A idade chega: 70');
    expect(text('.metric dd')).toBe('70');

    await press('ArrowRight');
    expect(text('.explain h2')).toBe('Primeira pergunta: idade < 12?');
    await press('ArrowLeft');
    expect(text('.explain h2')).toBe('A idade chega: 70');
  });

  it('não troca o passo quando as setas são usadas nas abas de linguagem', async () => {
    const { page, text, press } = await render();
    await press('ArrowRight', page.querySelector('[role="tab"]')!);
    expect(text('.explain h2')).toBe('Decidir: o programa escolhe um caminho');
  });

  it('esconde de novo a resposta do teste rápido ao trocar de passo', async () => {
    const { fixture, page, press } = await render();
    (page.querySelector('.quiz__btn') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(page.querySelector('.quiz__answer')?.textContent).toContain('Três');
    await press('ArrowRight');
    expect(page.querySelector('.quiz__answer')).toBeNull();
  });

  it('troca a linguagem do código e guarda a escolha para as próximas lições', async () => {
    const { fixture, page, text } = await render();
    expect(text('.line__text')).toBe('leia idade');

    const python = Array.from(page.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find((tab) => tab.textContent?.trim() === 'Python')!;
    python.click();
    await fixture.whenStable();
    expect(text('.line__text')).toBe('idade = int(input())');
    expect(python.getAttribute('aria-selected')).toBe('true');
    expect(text('.run')).toBe('python3 main.py   (Windows: py main.py)');
    expect(JSON.parse(localStorage.getItem('labtech.progress')!).lang).toBe('py');

    // Outra lição aberta depois (novo app, mesma escolha salva no navegador) já começa em Python.
    TestBed.resetTestingModule();
    const again = await render();
    expect(again.text('.line__text')).toBe('idade = int(input())');
  });

  it('reabre no passo onde o aluno parou e guarda cada passo novo', async () => {
    const saved = { version: 1, lang: null, os: null, lessons: { 'logica-05': { step: 4, total: 8, done: false } }, reviews: {} };
    localStorage.setItem('labtech.progress', JSON.stringify(saved));
    const { text, press } = await render();
    expect(text('.explain h2')).toBe('Segunda pergunta: idade >= 60?');

    await press('ArrowRight');
    expect(JSON.parse(localStorage.getItem('labtech.progress')!).lessons['logica-05']).toEqual({ step: 5, total: 8, done: false });
  });

  it('lição já concluída reabre no passo 1', async () => {
    const saved = { version: 1, lang: null, os: null, lessons: { 'logica-05': { step: 6, total: 8, done: true } }, reviews: {} };
    localStorage.setItem('labtech.progress', JSON.stringify(saved));
    const { text } = await render();
    expect(text('.explain h2')).toBe('Decidir: o programa escolhe um caminho');
  });

  it('mostrar a resposta põe a pergunta na fila de revisões de amanhã e avisa', async () => {
    const { fixture, page, text } = await render();
    expect(text('.quiz__note')).toBeUndefined();
    (page.querySelector('.quiz__btn') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(text('.quiz__note')).toBe('Está nas suas revisões: volta amanhã, na aba Provas.');
    const review = JSON.parse(localStorage.getItem('labtech.progress')!).reviews['logica-05#1'];
    expect(review).toEqual({ lessonId: 'logica-05', step: 1, stage: 0, due: '2026-12-10', since: '2026-12-09' });
  });

  it('com "reduzir movimento", o pacote fica parado no destino e não há Pausar/Repetir', async () => {
    const { page, press } = await render(true);
    await press('ArrowRight'); // passo 2: da entrada (80, 250) até a primeira pergunta (230, 165)
    const packet = page.querySelector('.packet');
    expect([packet?.getAttribute('cx'), packet?.getAttribute('cy')]).toEqual(['230', '152']);
    expect(page.querySelector('.scene-btn')).toBeNull();
  });

  it('sem "reduzir movimento", o pacote começa no início do caminho', async () => {
    const { page, press } = await render(false);
    await press('ArrowRight');
    const packet = page.querySelector('.packet');
    expect([packet?.getAttribute('cx'), packet?.getAttribute('cy')]).toEqual(['80', '237']);
    expect(page.querySelector('.scene-btn')?.textContent?.trim()).toBe('Pausar');
  });
});
