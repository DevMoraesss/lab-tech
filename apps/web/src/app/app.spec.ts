import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('mostra o cabeçalho com o logo e a aba Aprender ativa', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('.brand')?.textContent).toContain('Lab Tech');
    expect(page.querySelector('.tab.is-active')?.textContent).toContain('Aprender');
  });

  it('marca as abas sem tela como "em breve" e sem link', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const soon = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.tab--soon'));

    expect(soon.map((tab) => tab.textContent?.trim())).toEqual([
      'Prática (em breve)',
      'Laboratório (em breve)',
      'Resumos (em breve)',
      'Provas (em breve)',
    ]);
    expect(soon.every((tab) => tab.tagName === 'SPAN' && tab.getAttribute('aria-disabled') === 'true')).toBe(true);
  });
});
