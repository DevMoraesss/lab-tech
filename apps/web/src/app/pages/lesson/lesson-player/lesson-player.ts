import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import type { Lesson, LessonIndexEntry } from '@content/schema/lesson';
import { resumeIndex, reviewKey, reviewNote } from '../../../shared/progress/progress';
import { ProgressStore } from '../../../shared/progress/progress-store';
import { CodePanel } from '../code-panel/code-panel';
import { IsoScene } from '../iso-scene/iso-scene';
import { PacketAnimator } from '../packet-animator';
import { StepPanel } from '../step-panel/step-panel';

/**
 * Motor da lição: recebe uma lição (JSON de content/lessons) e controla o passo atual. Desenha o cabeçalho,
 * as métricas, a cena, o código, o stepper e o painel do passo (StepPanel). Toda lição usa este mesmo componente.
 * Atalhos: ← → trocam o passo, R repete a animação e Espaço pausa (fora de campos de texto e das abas).
 * O passo atual fica salvo no ProgressStore: a lição reabre onde o aluno parou.
 */
@Component({
  selector: 'app-lesson-player',
  imports: [IsoScene, CodePanel, StepPanel],
  templateUrl: './lesson-player.html',
  styleUrl: './lesson-player.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [PacketAnimator],
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class LessonPlayer {
  readonly lesson = input.required<Lesson>();
  readonly trackSize = input.required<number>(); // quantas lições a trilha tem ("Lição 5 de 8")
  readonly nextLesson = input<LessonIndexEntry | null>(null);
  readonly trackLink = input.required<string>();

  protected readonly animator = inject(PacketAnimator);
  private readonly progress = inject(ProgressStore);

  // O passo é recalculado quando outra lição chega (o Angular reaproveita o componente entre lições) e quando
  // o progresso salvo entra, logo depois que a página carrega: abre onde o aluno parou (concluída = passo 1).
  protected readonly index = linkedSignal({
    source: () => ({ lesson: this.lesson(), loaded: this.progress.loaded() }),
    computation: ({ lesson }) => untracked(() => resumeIndex(this.progress.lessons()[lesson.id], lesson.steps.length)),
  });
  protected readonly step = computed(() => this.lesson().steps[this.index()]);
  protected readonly total = computed(() => this.lesson().steps.length);
  protected readonly isLast = computed(() => this.index() === this.total() - 1);
  protected readonly nextStep = computed(() => this.lesson().steps[this.index() + 1] ?? null);

  // Recado do teste rápido: quando a pergunta deste passo volta na aba Provas.
  protected readonly reviewNote = computed(() => {
    const item = this.progress.reviews()[reviewKey(this.lesson().id, this.index() + 1)];
    return item ? reviewNote(item, this.progress.today()) : null;
  });

  constructor() {
    // Passo novo = pacote do começo do caminho.
    effect(() => {
      this.step();
      untracked(() => this.animator.restart());
    });

    // Guarda o passo atual. Só depois que o progresso salvo entrou, para não trocar o salvo pelo passo 1 do HTML.
    effect(() => {
      const lesson = this.lesson();
      const step = this.index() + 1;
      if (this.progress.loaded()) untracked(() => this.progress.visit(lesson.id, step, lesson.steps.length));
    });
  }

  /** O aluno abriu a resposta do teste rápido: a pergunta entra na fila de revisões (D+1). */
  protected onQuizRevealed(): void {
    this.progress.addReview(this.lesson().id, this.index() + 1);
  }

  protected goTo(index: number): void {
    this.index.set(Math.min(Math.max(index, 0), this.total() - 1));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select, [contenteditable="true"], [role="tablist"]')) return;
    switch (event.key) {
      case 'ArrowRight':
        this.goTo(this.index() + 1);
        break;
      case 'ArrowLeft':
        this.goTo(this.index() - 1);
        break;
      case 'r':
      case 'R':
        this.animator.restart();
        break;
      case ' ':
        if (target?.closest('button, a, summary')) return; // Espaço num botão é para apertar o botão
        this.animator.toggle();
        break;
      default:
        return;
    }
    event.preventDefault();
  }
}
