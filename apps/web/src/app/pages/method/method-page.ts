import { ChangeDetectionStrategy, Component, ElementRef, computed, signal, viewChildren } from '@angular/core';
import metodoJson from '@content/metodo.json';
import type { MethodContent } from '@content/schema/method';
import { METHOD_STEP_COLORS } from '../../shared/palette';

const content: MethodContent = metodoJson;

@Component({
  selector: 'app-method-page',
  templateUrl: './method-page.html',
  styleUrl: './method-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MethodPage {
  protected readonly modes = Object.entries(content.modes).map(([key, mode]) => ({ key, ...mode }));
  protected readonly followTheData = content.followTheData;
  protected readonly goldenRules = content.goldenRules;

  protected readonly selected = signal(0);
  protected readonly mode = computed(() => this.modes[this.selected()]);

  // Os 6 passos com a pergunta e o exemplo do modo escolhido.
  protected readonly steps = computed(() =>
    content.steps.map((step, i) => ({
      ...step,
      color: METHOD_STEP_COLORS[i],
      question: this.mode().q[i],
      example: this.mode().ex[i],
    })),
  );

  private readonly tabs = viewChildren<ElementRef<HTMLButtonElement>>('tab');

  // Teclado nas abas: ← → andam (dando a volta), Home e End vão para a primeira e a última.
  protected onTabKeydown(event: KeyboardEvent): void {
    const last = this.modes.length - 1;
    const current = this.selected();
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = current === last ? 0 : current + 1;
        break;
      case 'ArrowLeft':
        next = current === 0 ? last : current - 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.selected.set(next);
    this.tabs()[next].nativeElement.focus();
  }
}
