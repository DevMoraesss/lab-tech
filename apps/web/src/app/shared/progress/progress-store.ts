import { Injectable, InjectionToken, afterNextRender, computed, inject, signal } from '@angular/core';
import type { OsKey } from '@content/schema/environment';
import type { CodeLang } from '@content/schema/lesson';
import {
  CODE_LANGS,
  type ProgressData,
  type ReviewItem,
  dayKey,
  dueReviews,
  emptyProgress,
  nextReview,
  parseProgress,
  reviewKey,
  withAnswer,
  withReview,
  withVisit,
  withoutReview,
} from './progress';

/** Relógio do progresso. Os testes trocam por uma data fixa para simular "amanhã" ou "daqui a 30 dias". */
export const NOW = new InjectionToken<() => Date>('NOW', { providedIn: 'root', factory: () => () => new Date() });

const STORAGE_KEY = 'labtech.progress';
const OLD_LANG_KEY = 'labtech.codeLang'; // onde a Fase 2 guardava a linguagem: é lida uma vez e apagada

/**
 * Progresso do aluno sem login: onde parou em cada lição, lições concluídas, revisões da aba Provas,
 * linguagem do código e sistema do /ambiente. Fica numa chave só do localStorage (só progresso,
 * nenhum dado pessoal), pronta para a Fase 4 mesclar com a conta.
 * O HTML do build sai sem progresso; o salvo entra logo depois que a página carrega (loaded = true).
 */
@Injectable({ providedIn: 'root' })
export class ProgressStore {
  private readonly now = inject(NOW);
  private readonly data = signal<ProgressData>(emptyProgress());

  readonly loaded = signal(false);
  readonly today = signal(dayKey(this.now()));

  readonly lang = computed<CodeLang>(() => this.data().lang ?? 'pseudo');
  readonly os = computed(() => this.data().os);
  readonly lessons = computed(() => this.data().lessons);
  readonly reviews = computed(() => this.data().reviews);
  readonly due = computed(() => dueReviews(this.data(), this.today()));
  readonly next = computed(() => nextReview(this.data(), this.today()));

  constructor() {
    afterNextRender(() => {
      this.load();
      // Outra aba do site gravou progresso: atualiza esta também (ex.: revisões feitas na aba Provas).
      window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY || event.key === null) this.load();
      });
    });
  }

  /** Lê de novo o que está salvo e o dia de hoje (a aba Provas chama ao abrir, para valer a data atual). */
  load(): void {
    this.today.set(dayKey(this.now()));
    this.data.set(readSaved() ?? this.data());
    this.loaded.set(true);
  }

  setLang(lang: CodeLang): void {
    this.change((data) => (data.lang === lang ? data : { ...data, lang }));
  }

  setOs(os: OsKey): void {
    this.change((data) => (data.os === os ? data : { ...data, os }));
  }

  visit(lessonId: string, step: number, total: number): void {
    this.change((data) => withVisit(data, lessonId, step, total));
  }

  addReview(lessonId: string, step: number): void {
    this.change((data) => withReview(data, lessonId, step, this.today()));
  }

  /** Registra "lembrei" ou "não lembrei" e devolve a pergunta com a nova data. */
  answer(item: ReviewItem, remembered: boolean): ReviewItem {
    const key = reviewKey(item.lessonId, item.step);
    this.change((data) => withAnswer(data, key, remembered, this.today()));
    return this.data().reviews[key] ?? item;
  }

  forget(item: ReviewItem): void {
    this.change((data) => withoutReview(data, reviewKey(item.lessonId, item.step)));
  }

  private change(update: (data: ProgressData) => ProgressData): void {
    if (!this.loaded()) this.load(); // clique antes de o salvo entrar: lê primeiro, para não apagar nada
    // Parte do que está salvo agora, e não da cópia desta aba: com duas abas abertas, uma não apaga a outra.
    const before = readSaved() ?? this.data();
    const after = update(before);
    if (after !== before) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(after));
      } catch {
        // Navegador sem armazenamento (ex.: bloqueado): o progresso vale só até fechar a página.
      }
    }
    this.data.set(after);
  }
}

/** O progresso salvo, ou null quando não há armazenamento (no build, sem navegador, ou bloqueado). */
function readSaved(): ProgressData | null {
  try {
    const data = parseProgress(localStorage.getItem(STORAGE_KEY));
    const oldLang = localStorage.getItem(OLD_LANG_KEY) as CodeLang | null;
    if (oldLang !== null) {
      if (data.lang === null && CODE_LANGS.includes(oldLang)) {
        data.lang = oldLang;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
      localStorage.removeItem(OLD_LANG_KEY);
    }
    return data;
  } catch {
    return null;
  }
}
