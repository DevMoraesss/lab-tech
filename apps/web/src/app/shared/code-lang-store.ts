import { Injectable, afterNextRender, signal } from '@angular/core';
import type { CodeLang } from '@content/schema/lesson';

const STORAGE_KEY = 'labtech.codeLang';
const LANGS: CodeLang[] = ['pseudo', 'cs', 'py', 'cpp', 'ts', 'java'];

/**
 * Linguagem escolhida no painel de código. Vale para todas as lições e fica salva no navegador
 * (localStorage: só a preferência, nenhum dado pessoal). O HTML do build sai em pseudocódigo; a escolha
 * salva entra logo depois que a página carrega, para não brigar com o HTML pronto.
 */
@Injectable({ providedIn: 'root' })
export class CodeLangStore {
  readonly lang = signal<CodeLang>('pseudo');

  constructor() {
    afterNextRender(() => {
      const saved = readSaved();
      if (saved) this.lang.set(saved);
    });
  }

  choose(lang: CodeLang): void {
    this.lang.set(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Navegador sem armazenamento (ex.: bloqueado): a escolha vale só até fechar a página.
    }
  }
}

function readSaved(): CodeLang | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return LANGS.includes(value as CodeLang) ? (value as CodeLang) : null;
  } catch {
    return null;
  }
}
