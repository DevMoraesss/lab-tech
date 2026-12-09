import { TestBed } from '@angular/core/testing';
import { MethodPage } from './method-page';

describe('MethodPage', () => {
  async function render() {
    const fixture = TestBed.createComponent(MethodPage);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const tabs = Array.from(page.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    return { fixture, page, tabs };
  }

  it('abre em "Criar algo novo" com os 6 passos do exemplo resolvido', async () => {
    const { page, tabs } = await render();

    expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(page.querySelector('.example h2')?.textContent).toContain('Favoritar lição');
    expect(page.querySelectorAll('.step')).toHaveLength(6);
    expect(page.querySelector('.step__question')?.textContent).toContain('Quem vai usar');
  });

  it('troca o exemplo ao clicar em "Debugar um erro"', async () => {
    const { fixture, page, tabs } = await render();

    tabs[2].click();
    await fixture.whenStable();

    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect(page.querySelector('.example h2')?.textContent).toContain('NaN');
  });

  it('anda pelas abas com as setas do teclado e dá a volta no fim', async () => {
    const { fixture, tabs } = await render();

    tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    await fixture.whenStable();

    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[2]);
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([-1, -1, 0]);
  });
});
