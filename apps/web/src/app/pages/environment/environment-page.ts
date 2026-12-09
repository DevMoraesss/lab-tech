import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import ambienteJson from '@content/ambiente.json';
import type { EnvironmentContent, OsKey, ToolKey } from '@content/schema/environment';
import { ProgressStore } from '../../shared/progress/progress-store';

// O JSON tem pares [chave, rótulo]; o TypeScript lê como string[][], por isso a conversão.
const content = ambienteJson as EnvironmentContent;

// Cores das 4 caixas "do seu código até a CPU", como no canvas.
const PIPELINE_COLORS = ['var(--surface)', 'var(--yellow)', 'var(--blue)', 'var(--ok-soft)'];

@Component({
  selector: 'app-environment-page',
  templateUrl: './environment-page.html',
  styleUrl: './environment-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnvironmentPage {
  protected readonly osList = content.os;
  protected readonly toolList = content.tools;

  private readonly progress = inject(ProgressStore);

  // Começa em Windows + Base, como no canvas. O sistema escolhido fica salvo no navegador e volta na próxima visita.
  protected readonly os = computed<OsKey>(() => this.progress.os() ?? 'win');
  protected readonly tool = signal<ToolKey>('base');

  protected readonly title = computed(() => `${this.labelOf(this.toolList, this.tool())} no ${this.labelOf(this.osList, this.os())}`);
  protected readonly steps = computed(() => content.install[this.tool()][this.os()]);
  protected readonly stepCount = computed(() => (this.steps().length === 1 ? '1 passo' : `${this.steps().length} passos`));
  protected readonly hello = computed(() => content.hello[this.tool()]);
  protected readonly run = computed(() => this.hello().run[this.os()]);
  protected readonly pipeline = computed(() =>
    content.pipeline[this.tool()].steps.map(([name, what], i) => ({ name, what, color: PIPELINE_COLORS[i] })),
  );
  protected readonly pipelineInfo = computed(() => content.pipeline[this.tool()]);
  protected readonly trouble = computed(() => content.troubleshooting[this.tool()]);

  protected chooseOs(os: OsKey): void {
    this.progress.setOs(os);
  }

  private labelOf<K extends string>(list: [K, string][], key: K): string {
    return list.find(([k]) => k === key)?.[1] ?? key;
  }
}
