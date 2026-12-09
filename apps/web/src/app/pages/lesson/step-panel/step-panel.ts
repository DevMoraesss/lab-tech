import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { LessonIndexEntry, Step } from '@content/schema/lesson';
import { stepTagColor } from '../../../shared/palette';

/**
 * Painel ao lado da cena: explicação do passo (texto, analogia, ideia-chave, vocabulário e Voltar/Próximo),
 * teste rápido "sem olhar" e o quadro "Pense como dev · Se quebrar aqui".
 */
@Component({
  selector: 'app-step-panel',
  imports: [RouterLink],
  templateUrl: './step-panel.html',
  styleUrl: './step-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StepPanel {
  readonly step = input.required<Step>();
  readonly stepIndex = input.required<number>();
  readonly total = input.required<number>();
  readonly nextStep = input<Step | null>(null);
  readonly nextLesson = input<LessonIndexEntry | null>(null); // no último passo, o botão leva à próxima lição
  readonly trackLink = input.required<string>();
  readonly reviewNote = input<string | null>(null); // quando a pergunta volta na aba Provas
  readonly go = output<number>(); // pede para ir a outro passo (Voltar/Próximo)
  readonly quizRevealed = output(); // abriu a resposta: a pergunta entra na fila de revisões

  protected readonly tagColor = computed(() => stepTagColor(this.step().tag, this.step().kind));

  // A resposta do teste rápido fica escondida a cada passo novo.
  protected readonly revealed = linkedSignal(() => (this.step(), false));

  protected toggleAnswer(): void {
    const show = !this.revealed();
    this.revealed.set(show);
    if (show) this.quizRevealed.emit();
  }
}
