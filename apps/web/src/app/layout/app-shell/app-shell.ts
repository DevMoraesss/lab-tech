import { ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-shell',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShell {
  // Abas que ainda não têm tela. Provas chega na Fase 3; as outras, depois.
  protected readonly soonTabs = ['Prática', 'Laboratório', 'Resumos', 'Provas'];

  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  // Um href="#conteudo" voltaria para a página inicial por causa do <base href="/">.
  // Por isso o link de pular move o foco direto para o <main>.
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
