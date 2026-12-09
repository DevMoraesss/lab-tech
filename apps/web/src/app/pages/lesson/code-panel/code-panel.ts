import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';
import ambienteJson from '@content/ambiente.json';
import type { EnvironmentContent, ToolKey } from '@content/schema/environment';
import type { CodeLang } from '@content/schema/lesson';
import { ProgressStore } from '../../../shared/progress/progress-store';

const environment = ambienteJson as EnvironmentContent;

const LANG_LABELS: [CodeLang, string][] = [
  ['pseudo', 'Pseudocódigo'],
  ['cs', 'C#'],
  ['py', 'Python'],
  ['cpp', 'C++'],
  ['ts', 'TypeScript'],
  ['java', 'Java'],
];

/**
 * "Como rodar" de cada linguagem, montado com os comandos de content/ambiente.json (os mesmos da tela
 * Preparar o ambiente, com data de conferência): o comando do macOS/Linux e, se o Windows for diferente,
 * o dele entre parênteses.
 */
export function runHint(lang: CodeLang): string {
  if (lang === 'pseudo') return 'pseudocódigo não roda: é o plano em português';
  const run = environment.hello[lang as ToolKey].run;
  const unix = run.linux.join(' → ');
  const windows = run.win.join(' → ');
  return windows === unix ? unix : `${unix}   (Windows: ${windows})`;
}

/** Painel de código da lição: abas das linguagens, linhas numeradas e as linhas do passo em destaque. */
@Component({
  selector: 'app-code-panel',
  imports: [RouterLink],
  templateUrl: './code-panel.html',
  styleUrl: './code-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodePanel {
  readonly code = input.required<Partial<Record<CodeLang, string[]>>>();
  readonly highlight = input.required<Partial<Record<CodeLang, number[]>>>();

  private readonly store = inject(ProgressStore);
  private readonly tabs = viewChildren<ElementRef<HTMLButtonElement>>('tab');

  protected readonly langs = computed(() => LANG_LABELS.filter(([key]) => this.code()[key]));

  // A linguagem salva, se esta lição tiver código nela; senão, a primeira que tiver.
  protected readonly lang = computed(() => {
    const saved = this.store.lang();
    return this.code()[saved] ? saved : this.langs()[0][0];
  });

  protected readonly lines = computed(() => {
    const active = new Set(this.highlight()[this.lang()] ?? []);
    return (this.code()[this.lang()] ?? []).map((text, i) => ({ number: i + 1, text, active: active.has(i + 1) }));
  });

  protected readonly runHint = computed(() => runHint(this.lang()));

  protected choose(lang: CodeLang): void {
    this.store.setLang(lang);
  }

  // Teclado nas abas, igual ao da tela do método: ← → andam (dando a volta), Home e End vão às pontas.
  protected onTabKeydown(event: KeyboardEvent): void {
    const langs = this.langs();
    const last = langs.length - 1;
    const current = langs.findIndex(([key]) => key === this.lang());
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
    this.choose(langs[next][0]);
    this.tabs()[next].nativeElement.focus();
  }
}
