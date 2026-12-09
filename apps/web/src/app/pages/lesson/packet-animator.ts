import { DestroyRef, Injectable, afterNextRender, inject, signal } from '@angular/core';

// O pacote anda o caminho em 2,4 s, espera 0,8 s no destino e repete (docs/CONTEUDO.md).
export const TRAVEL_MS = 2400;
export const HOLD_MS = 800;

/** Fração do caminho já andada (0 a 1) depois de `elapsed` ms de animação, contando as repetições. */
export function packetProgress(elapsed: number): number {
  const inCycle = elapsed % (TRAVEL_MS + HOLD_MS);
  return Math.min(inCycle / TRAVEL_MS, 1);
}

/**
 * Relógio da animação do pacote, um por lição aberta. `progress` vai de 0 a 1 e a cena desenha o pacote
 * nesse ponto do caminho. Só anda no navegador: o HTML do build sai com o pacote no início.
 * Com "reduzir movimento" ligado no sistema, não anima: o pacote fica parado no destino.
 */
@Injectable()
export class PacketAnimator {
  readonly progress = signal(0);
  readonly playing = signal(true);
  readonly reducedMotion = signal(false);

  private elapsed = 0;
  private lastTime: number | null = null;
  private frame: number | null = null;
  private started = false;

  constructor() {
    afterNextRender(() => {
      const query = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
      this.reducedMotion.set(query?.matches ?? false);
      query?.addEventListener('change', (event) => {
        this.reducedMotion.set(event.matches);
        this.restart();
      });
      this.started = true;
      this.restart();
    });
    inject(DestroyRef).onDestroy(() => this.cancelFrame());
  }

  /** Volta o pacote ao início do caminho e anima de novo (botão Repetir, tecla R, troca de passo). */
  restart(): void {
    this.elapsed = 0;
    this.lastTime = null;
    this.cancelFrame();
    if (this.reducedMotion()) {
      this.playing.set(false);
      this.progress.set(1);
      return;
    }
    this.progress.set(0);
    this.playing.set(true);
    this.scheduleFrame();
  }

  /** Pausa ou continua de onde parou (botão Pausar/Continuar, tecla Espaço). */
  toggle(): void {
    if (this.reducedMotion()) return;
    if (this.playing()) {
      this.playing.set(false);
      this.cancelFrame();
    } else {
      this.playing.set(true);
      this.lastTime = null;
      this.scheduleFrame();
    }
  }

  /** Um quadro: soma o tempo desde o quadro anterior e recalcula a posição. */
  tick(now: number): void {
    if (this.lastTime !== null) this.elapsed += now - this.lastTime;
    this.lastTime = now;
    this.progress.set(packetProgress(this.elapsed));
  }

  private scheduleFrame(): void {
    if (!this.started || typeof requestAnimationFrame !== 'function') return;
    this.frame = requestAnimationFrame((now) => {
      this.tick(now);
      if (this.playing()) this.scheduleFrame();
    });
  }

  private cancelFrame(): void {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
  }
}
