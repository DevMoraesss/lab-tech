import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { NOW } from './shared/progress/progress-store';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), { provide: NOW, useValue: () => new Date(2026, 11, 9, 10) }],
    }).compileComponents();
  });

  it('mostra o cabeçalho com o logo e a aba Aprender ativa', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('.brand')?.textContent).toContain('Lab Tech');
    expect(page.querySelector('.tab.is-active')?.textContent).toContain('Aprender');
  });

  beforeEach(() => localStorage.clear());

  it('marca as abas sem tela como "em breve" e sem link', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const soon = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.tab--soon'));

    expect(soon.map((tab) => tab.textContent?.trim())).toEqual([
      'Prática (em breve)',
      'Laboratório (em breve)',
      'Resumos (em breve)',
    ]);
    expect(soon.every((tab) => tab.tagName === 'SPAN' && tab.getAttribute('aria-disabled') === 'true')).toBe(true);
  });

  it('a aba Provas é um link e mostra quantas revisões vencem hoje', async () => {
    const review = (step: number, due: string) => ({ lessonId: 'logica-05', step, stage: 0, due, since: '2026-12-01' });
    const reviews = { 'logica-05#2': review(2, '2026-12-09'), 'logica-05#3': review(3, '2026-12-08'), 'logica-05#4': review(4, '2026-12-12') };
    localStorage.setItem('labtech.progress', JSON.stringify({ version: 1, lang: null, os: null, lessons: {}, reviews }));
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const provas = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a.tab')).at(-1)!;

    expect(provas.getAttribute('href')).toBe('/provas');
    expect(provas.textContent?.replace(/\s+/g, ' ').trim()).toBe('Provas 2 para revisar hoje');
  });
});
