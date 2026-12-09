import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <div class="page">
      <span class="pill" style="background: var(--sand)">Erro 404</span>
      <h1 class="page-title">Página não encontrada</h1>
      <p class="lead">Este endereço não existe ou a lição ainda está sendo construída.</p>
      <p class="back"><a class="btn btn--primary" routerLink="/">Voltar ao início</a></p>
    </div>
  `,
  styles: `
    .back {
      margin-top: 28px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPage {}
