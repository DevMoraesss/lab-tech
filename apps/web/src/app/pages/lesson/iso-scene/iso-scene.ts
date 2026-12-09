import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Lesson, Step } from '@content/schema/lesson';
import { describeScene, sceneBlocks, sceneBubble, sceneLines, scenePacket, scenePlane } from '../scene-geometry';

/**
 * Cena isométrica de um passo: plano com grade, linhas, blocos com rótulo, balão e pacote, num SVG de
 * 680 x 430 (viewBox) que encolhe junto com a tela. Só desenha: quem decide o passo e a posição do pacote
 * (`progress`, de 0 a 1) é o LessonPlayer.
 */
@Component({
  selector: 'app-iso-scene',
  templateUrl: './iso-scene.html',
  styleUrl: './iso-scene.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IsoScene {
  readonly lesson = input.required<Pick<Lesson, 'scene' | 'legend'>>();
  readonly step = input.required<Step>();
  readonly progress = input(0);

  protected readonly viewBox = computed(() => `0 0 ${this.lesson().scene.width} ${this.lesson().scene.height}`);
  protected readonly plane = computed(() => scenePlane(this.lesson().scene));
  protected readonly lines = computed(() => sceneLines(this.lesson().scene, this.step()));
  protected readonly blocks = computed(() => sceneBlocks(this.lesson().scene, this.step()));
  protected readonly bubble = computed(() => sceneBubble(this.step()));
  protected readonly packet = computed(() => scenePacket(this.lesson().scene, this.step(), this.progress()));
  protected readonly description = computed(() => describeScene(this.lesson(), this.step()));
}
