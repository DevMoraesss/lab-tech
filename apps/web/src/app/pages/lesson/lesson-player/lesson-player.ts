import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import type { Lesson, LessonIndexEntry } from '@content/schema/lesson';
import { CodePanel } from '../code-panel/code-panel';
import { IsoScene } from '../iso-scene/iso-scene';
import { PacketAnimator } from '../packet-animator';
import { StepPanel } from '../step-panel/step-panel';

/**
 * Motor da lição: recebe uma lição (JSON de content/lessons) e controla o passo atual. Desenha o cabeçalho,
 * as métricas, a cena, o código, o stepper e o painel do passo (StepPanel). Toda lição usa este mesmo componente.
 * Atalhos: ← → trocam o passo, R repete a animação e Espaço pausa (fora de campos de texto e das abas).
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

  // Volta para o passo 1 quando outra lição chega (o Angular reaproveita o componente entre lições).
  protected readonly index = linkedSignal(() => (this.lesson(), 0));
  protected readonly step = computed(() => this.lesson().steps[this.index()]);
  protected readonly total = computed(() => this.lesson().steps.length);
  protected readonly isLast = computed(() => this.index() === this.total() - 1);
  protected readonly nextStep = computed(() => this.lesson().steps[this.index() + 1] ?? null);

  constructor() {
    // Passo novo = pacote do começo do caminho.
    effect(() => {
      this.step();
      untracked(() => this.animator.restart());
    });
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
