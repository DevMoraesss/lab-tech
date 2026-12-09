import { TestBed } from '@angular/core/testing';
import ambienteJson from '@content/ambiente.json';
import type { EnvironmentContent } from '@content/schema/environment';
import { EnvironmentPage } from './environment-page';

const content = ambienteJson as EnvironmentContent;

describe('EnvironmentPage', () => {
  async function render() {
    const fixture = TestBed.createComponent(EnvironmentPage);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      Array.from(page.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === label)!;
    const text = (selector: string) => page.querySelector(selector)?.textContent ?? '';
    return { fixture, page, button, text };
  }

  it('abre em Windows + Base, como no canvas', async () => {
    const { button, text } = await render();

    expect(button('Windows').getAttribute('aria-pressed')).toBe('true');
    expect(button('Base: VS Code + Git').getAttribute('aria-pressed')).toBe('true');
    expect(text('.install__head h2')).toBe('Base: VS Code + Git no Windows');
    expect(text('.install__head .mono-hint')).toBe('3 passos · digite no terminal');
    expect(text('.install__steps')).toContain('winget install Git.Git');
  });

  it('troca os comandos ao escolher macOS e Python', async () => {
    const { fixture, button, text } = await render();

    button('macOS').click();
    button('Python').click();
    await fixture.whenStable();

    expect(button('Windows').getAttribute('aria-pressed')).toBe('false');
    expect(text('.install__head h2')).toBe('Python no macOS');
    expect(text('.install__steps')).toContain(content.install.py.mac[0].cmds[0]);
    expect(text('.hello')).toContain(content.hello.py.run.mac[0]);
    expect(text('.kind')).toBe(content.pipeline.py.kind);
  });

  it('mostra os erros comuns da ferramenta escolhida', async () => {
    const { fixture, page, button } = await render();

    button('C / C++').click();
    await fixture.whenStable();

    const symptoms = Array.from(page.querySelectorAll('.trouble dt')).map((dt) => dt.textContent);
    expect(symptoms).toEqual(content.troubleshooting.cpp.map(([symptom]) => symptom));
  });
});
