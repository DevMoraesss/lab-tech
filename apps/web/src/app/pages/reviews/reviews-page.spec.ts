import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { ReviewItem } from '../../shared/progress/progress';
import { NOW } from '../../shared/progress/progress-store';
import { ReviewsPage } from './reviews-page';

const review = (lessonId: string, step: number, stage: number, due: string | null): ReviewItem => ({
  lessonId,
  step,
  stage,
  due,
  since: '2026-12-01',
});

function save(...items: ReviewItem[]) {
  const reviews = Object.fromEntries(items.map((item) => [`${item.lessonId}#${item.step}`, item]));
  localStorage.setItem('labtech.progress', JSON.stringify({ version: 1, lang: null, os: null, lessons: {}, reviews }));
}

const saved = () => JSON.parse(localStorage.getItem('labtech.progress')!).reviews;

async function render() {
  TestBed.configureTestingModule({
    imports: [ReviewsPage],
    providers: [provideRouter([]), { provide: NOW, useValue: () => new Date(2026, 11, 9, 10) }], // hoje = 09/12/2026
  });
  const fixture = TestBed.createComponent(ReviewsPage);
  const page = fixture.nativeElement as HTMLElement;
  // Espera o progresso salvo entrar e o JSON das lições (import dinâmico) chegar: até não haver nada
  // "carregando" (aria-busy) na tela, com limite de 2 s para o teste não ficar preso.
  const settle = async () => {
    for (let i = 0; i < 100; i++) {
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 20));
      if (i > 1 && !page.querySelector('[aria-busy="true"]')) return;
    }
  };
  await settle();
  const text = (selector: string) => page.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const click = async (label: string) => {
    Array.from(page.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.trim().startsWith(label))!
      .click();
    await settle();
  };
  return { page, text, click };
}

describe('ReviewsPage', () => {
  beforeEach(() => localStorage.clear());

  it('mostra as perguntas vencidas, a mais atrasada primeiro, e anda a fila com Lembrei e Não lembrei', async () => {
    save(
      review('logica-05', 2, 1, '2026-12-09'), // D+3 que vence hoje
      review('logica-01', 1, 0, '2026-12-08'), // D+1 atrasada um dia
      review('logica-05', 3, 0, '2026-12-12'), // ainda não venceu
    );
    const { page, text, click } = await render();

    expect([text('.review__top .mono-label'), text('.review__stage')]).toEqual(['Pergunta 1 de 2', 'revisão D+1']);
    expect(text('.review h2')).toBe('Quais são as três partes de todo algoritmo?');
    expect(page.querySelector('.review__answer')).toBeNull();

    await click('Mostrar resposta');
    expect(text('.review__answer')).toBe('Entrada, processamento e saída.');
    await click('Lembrei');
    expect(saved()['logica-01#1']).toMatchObject({ stage: 1, due: '2026-12-11' }); // D+3: 2 dias depois
    expect(text('.feedback')).toBe('Lembrei: a pergunta volta em 2 dias.');

    expect([text('.review__top .mono-label'), text('.review__stage')]).toEqual(['Pergunta 2 de 2', 'revisão D+3']);
    expect(text('.review h2')).toBe('Por que a idade lida do teclado é convertida em número?');
    await click('Mostrar resposta');
    await click('Não lembrei');
    expect(saved()['logica-05#2']).toMatchObject({ stage: 0, due: '2026-12-10' });

    expect(text('.state h2')).toBe('Revisões de hoje concluídas');
    expect(text('.state')).toContain('Lembrei: 1 · Não lembrei: 1');
    expect(text('.state__next')).toBe('Próxima revisão: amanhã (10/12), 1 pergunta.');
    expect(document.activeElement?.textContent).toBe('Revisões de hoje concluídas');
  });

  it('mostra a fila por etapa, com as dominadas', async () => {
    save(review('logica-01', 1, 0, '2026-12-20'), review('logica-01', 2, 2, '2026-12-25'), review('logica-01', 3, 4, null));
    const { page, text } = await render();
    const counts = Array.from(page.querySelectorAll('.queue__list div')).map((li) => [li.children[0].textContent, li.children[1].textContent]);
    expect(counts).toEqual([['próxima D+1', '1'], ['próxima D+3', '0'], ['próxima D+7', '1'], ['próxima D+30', '0'], ['dominadas', '1']]);
    expect(text('.state h2')).toBe('Nada para revisar hoje');
    expect(text('.state__next')).toBe('Próxima revisão: em 11 dias (20/12), 1 pergunta.');
  });

  it('sem nenhuma revisão, explica como a fila começa', async () => {
    const { text } = await render();
    expect(text('.state h2')).toBe('Você ainda não tem revisões');
    expect(text('.state')).toContain('Mostrar resposta');
  });

  it('pergunta de uma lição que não existe mais sai da fila', async () => {
    save(review('logica-99', 1, 0, '2026-12-09'));
    const { text } = await render();
    expect(saved()).toEqual({});
    expect(text('.state h2')).toBe('Você ainda não tem revisões');
  });
});
