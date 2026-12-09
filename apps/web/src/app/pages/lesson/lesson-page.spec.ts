import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import logica05 from '@content/lessons/logica-05.json';
import type { Lesson } from '@content/schema/lesson';
import { LessonPage } from './lesson-page';

describe('LessonPage', () => {
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('a lista da trilha mostra quantas lições foram concluídas e marca cada uma', async () => {
    const lessons = { 'logica-01': { step: 8, total: 8, done: true }, 'logica-03': { step: 8, total: 8, done: true } };
    localStorage.setItem('labtech.progress', JSON.stringify({ version: 1, lang: null, os: null, lessons, reviews: {} }));
    TestBed.configureTestingModule({ imports: [LessonPage], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LessonPage);
    fixture.componentRef.setInput('lesson', logica05 as unknown as Lesson);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('.track-list__head .mono-hint')?.textContent).toBe('2/8 lições concluídas');
    const done = Array.from(page.querySelectorAll('.track-list__item')).map((item) => item.querySelector('.track-list__done') !== null);
    expect(done).toEqual([true, false, true, false, false, false, false, false]);
  });
});
