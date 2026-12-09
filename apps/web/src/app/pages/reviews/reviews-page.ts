import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Lesson } from '@content/schema/lesson';
import { findLessonEntry, loadLesson } from '../../shared/lessons';
import { MASTERED, REVIEW_DAYS, daysIfRemembered, relativeDay, shortDate } from '../../shared/progress/progress';
import { ProgressStore } from '../../shared/progress/progress-store';

/**
 * Rota /provas: as perguntas do teste rápido que vencem hoje, uma por vez. O aluno tenta lembrar, abre a
 * resposta e marca "Lembrei" (sobe uma etapa: D+1 → D+3 → D+7 → D+30 → dominada) ou "Não lembrei" (volta para a D+1).
 * As perguntas vêm do JSON de cada lição; a fila e as datas, do ProgressStore.
 */
@Component({
  selector: 'app-reviews-page',
  imports: [RouterLink],
  templateUrl: './reviews-page.html',
  styleUrl: './reviews-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsPage {
  protected readonly store = inject(ProgressStore);
  private readonly injector = inject(Injector);
  private readonly focusTarget = viewChild<ElementRef<HTMLElement>>('focus');
  private readonly answerText = viewChild<ElementRef<HTMLElement>>('answerText');

  private readonly lessons = signal<Record<string, Lesson | null>>({}); // JSON das lições com pergunta vencida
  private readonly requested = new Set<string>();

  protected readonly revealed = signal(false);
  protected readonly tally = signal({ remembered: 0, forgot: 0 }); // respostas desta visita
  protected readonly feedback = signal('');

  protected readonly answered = computed(() => this.tally().remembered + this.tally().forgot);
  protected readonly sessionTotal = computed(() => this.answered() + this.store.due().length);

  /** A pergunta da vez: a mais atrasada da fila de hoje. */
  protected readonly current = computed(() => {
    const item = this.store.due()[0];
    if (!item) return null;
    const entry = findLessonEntry(item.lessonId);
    const lesson = this.lessons()[item.lessonId];
    const days = daysIfRemembered(item.stage);
    return {
      item,
      entry,
      number: String(entry?.order ?? 0).padStart(2, '0'),
      loading: lesson === undefined,
      quiz: lesson?.steps[item.step - 1]?.quiz ?? null,
      stage: `D+${REVIEW_DAYS[item.stage]}`,
      ifRemembered: days === null ? 'fica dominada' : `volta em ${days} dias`,
    };
  });

  /** Quantas perguntas esperam cada etapa, e quantas já estão dominadas. */
  protected readonly queue = computed(() => {
    const items = Object.values(this.store.reviews());
    return {
      total: items.length,
      stages: REVIEW_DAYS.map((days, stage) => ({ label: `D+${days}`, count: items.filter((item) => item.stage === stage).length })),
      mastered: items.filter((item) => item.stage === MASTERED).length,
    };
  });

  protected readonly nextText = computed(() => {
    const next = this.store.next();
    if (!next) return null;
    const count = next.count === 1 ? '1 pergunta' : `${next.count} perguntas`;
    return `${relativeDay(next.day, this.store.today())} (${shortDate(next.day)}), ${count}`;
  });

  constructor() {
    // Relê o salvo e o dia de hoje ao abrir a aba (a página pode ter ficado aberta desde ontem).
    afterNextRender(() => this.store.load());

    // Baixa o JSON de cada lição que tem pergunta vencida (um arquivo pequeno por lição, só uma vez).
    effect(() => {
      for (const { lessonId } of this.store.due()) {
        if (this.requested.has(lessonId)) continue;
        this.requested.add(lessonId);
        void loadLesson(lessonId).then((lesson) => this.lessons.update((all) => ({ ...all, [lessonId]: lesson })));
      }
    });

    // Pergunta que sumiu do conteúdo (lição ou passo removido): sai da fila em vez de travar a tela.
    effect(() => {
      const current = this.current();
      if (current && !current.loading && !current.quiz) untracked(() => this.store.forget(current.item));
    });
  }

  protected reveal(): void {
    this.revealed.set(true);
    this.focusAfterRender(() => this.answerText());
  }

  protected answer(remembered: boolean): void {
    const current = this.current();
    if (!current) return;
    const updated = this.store.answer(current.item, remembered);
    this.tally.update((t) => (remembered ? { ...t, remembered: t.remembered + 1 } : { ...t, forgot: t.forgot + 1 }));
    this.revealed.set(false);
    if (!remembered) this.feedback.set('Não lembrei: a pergunta volta amanhã.');
    else if (updated.due === null) this.feedback.set('Lembrei: pergunta dominada, saiu das revisões.');
    else this.feedback.set(`Lembrei: a pergunta volta ${relativeDay(updated.due, this.store.today())}.`);
    // O foco vai para a próxima pergunta (ou para o resumo do dia), para quem usa teclado ou leitor de tela.
    this.focusAfterRender(() => this.focusTarget());
  }

  private focusAfterRender(target: () => ElementRef<HTMLElement> | undefined): void {
    afterNextRender(() => target()?.nativeElement.focus(), { injector: this.injector });
  }
}
