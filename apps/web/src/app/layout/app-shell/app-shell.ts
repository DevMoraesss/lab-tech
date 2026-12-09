import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { ProgressStore } from '../../shared/progress/progress-store';

@Component({
  selector: 'app-shell',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShell {
  // Abas que ainda não têm tela.
  protected readonly soonTabs = ['Prática', 'Laboratório', 'Resumos'];

  private readonly router = inject(Router);
  private readonly progress = inject(ProgressStore);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  // Provas fica ativa em /provas; Aprender, no resto do site (trilhas, lições, método, ambiente).
  protected readonly onReviews = computed(() => this.url().startsWith('/provas'));
  // Número na aba Provas: revisões vencidas hoje (só aparece depois que o progresso salvo entra).
  protected readonly dueCount = computed(() => (this.progress.loaded() ? this.progress.due().length : 0));

  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly tabs = viewChild.required<ElementRef<HTMLElement>>('tabs');
  private readonly injector = inject(Injector);

  constructor() {
    // No celular a faixa de abas rola para o lado: a cada página nova, rola até a aba ativa (ex.: Provas).
    effect(() => {
      this.onReviews();
      afterNextRender(
        () => {
          const nav = this.tabs().nativeElement;
          const active = nav.querySelector<HTMLElement>('.tab.is-active');
          if (active && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = active.offsetLeft - 8;
        },
        { injector: this.injector },
      );
    });
  }

  // Um href="#conteudo" voltaria para a página inicial por causa do <base href="/">.
  // Por isso o link de pular move o foco direto para o <main>.
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
