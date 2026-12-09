import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TrackPage } from './track-page';

async function render(code: string) {
  TestBed.configureTestingModule({ imports: [TrackPage], providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(TrackPage);
  fixture.componentRef.setInput('code', code);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('TrackPage', () => {
  it('lista as 8 lições da trilha de lógica, com link para cada uma', async () => {
    const page = await render('log');
    const cards = Array.from(page.querySelectorAll<HTMLAnchorElement>('.lesson-card'));
    expect(cards).toHaveLength(8);
    expect(cards[4].querySelector('h2')?.textContent).toBe('Decisões: se e senão');
    expect(cards[4].getAttribute('href')).toBe('/licao/logica-05');
  });

  it('trilha ainda sem lições mostra "sendo escritas"', async () => {
    const page = await render('cli');
    expect(page.querySelector('.empty')?.textContent).toContain('ainda estão sendo escritas');
  });

  it('código que não existe mostra a página não encontrada', async () => {
    const page = await render('xyz');
    expect(page.querySelector('h1')?.textContent).toBe('Página não encontrada');
  });
});
