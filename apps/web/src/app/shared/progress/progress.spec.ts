import { TestBed } from '@angular/core/testing';
import {
  MASTERED,
  addDays,
  dayKey,
  dueReviews,
  emptyProgress,
  nextReview,
  parseProgress,
  relativeDay,
  resumeIndex,
  reviewNote,
  withAnswer,
  withReview,
  withVisit,
} from './progress';
import { NOW, ProgressStore } from './progress-store';

const KEY = 'logica-05#3';

describe('dias', () => {
  it('soma dias atravessando mês, ano e ano bissexto', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-09', 30)).toBe('2027-01-08');
  });

  it('usa o dia do relógio do aluno, não o de Greenwich', () => {
    expect(dayKey(new Date(2026, 11, 9, 23, 30))).toBe('2026-12-09');
  });

  it('escreve a distância como hoje, amanhã ou em N dias', () => {
    expect(relativeDay('2026-12-09', '2026-12-09')).toBe('hoje');
    expect(relativeDay('2026-12-10', '2026-12-09')).toBe('amanhã');
    expect(relativeDay('2026-12-13', '2026-12-09')).toBe('em 4 dias');
  });
});

describe('revisão espaçada', () => {
  const start = withReview(emptyProgress(), 'logica-05', 3, '2026-12-09');

  it('a pergunta respondida entra na fila para amanhã (D+1), e responder de novo não muda a data', () => {
    expect(start.reviews[KEY]).toEqual({ lessonId: 'logica-05', step: 3, stage: 0, due: '2026-12-10', since: '2026-12-09' });
    expect(withReview(start, 'logica-05', 3, '2026-12-11')).toBe(start);
  });

  it('lembrando no dia certo, volta em D+3, D+7 e D+30 e depois fica dominada', () => {
    let data = withAnswer(start, KEY, true, '2026-12-10'); // D+1
    expect(data.reviews[KEY].due).toBe('2026-12-12'); // D+3
    data = withAnswer(data, KEY, true, '2026-12-12');
    expect(data.reviews[KEY].due).toBe('2026-12-16'); // D+7
    data = withAnswer(data, KEY, true, '2026-12-16');
    expect(data.reviews[KEY].due).toBe('2027-01-08'); // D+30
    data = withAnswer(data, KEY, true, '2027-01-08');
    expect(data.reviews[KEY]).toMatchObject({ stage: MASTERED, due: null });
    expect(dueReviews(data, '2027-12-31')).toEqual([]);
  });

  it('revisando atrasado, a próxima conta de hoje e não já nasce vencida', () => {
    const data = withAnswer(start, KEY, true, '2026-12-20'); // D+1 feita 10 dias depois
    expect(data.reviews[KEY].due).toBe('2026-12-22');
  });

  it('"não lembrei" volta para a D+1', () => {
    const ahead = withAnswer(withAnswer(start, KEY, true, '2026-12-10'), KEY, true, '2026-12-12');
    const data = withAnswer(ahead, KEY, false, '2026-12-16');
    expect(data.reviews[KEY]).toMatchObject({ stage: 0, due: '2026-12-17' });
  });

  it('lista as vencidas das mais atrasadas para as mais novas e diz qual é a próxima', () => {
    let data = withReview(start, 'logica-01', 2, '2026-12-08');
    data = withReview(data, 'logica-01', 5, '2026-12-11');
    expect(dueReviews(data, '2026-12-10').map((item) => `${item.lessonId}#${item.step}`)).toEqual(['logica-01#2', KEY]);
    expect(nextReview(data, '2026-12-10')).toEqual({ day: '2026-12-12', count: 1 });
  });

  it('o recado do teste rápido diz quando a pergunta volta', () => {
    expect(reviewNote(start.reviews[KEY], '2026-12-09')).toBe('Está nas suas revisões: volta amanhã, na aba Provas.');
  });
});

describe('onde parou na lição', () => {
  it('guarda o último passo e marca concluída ao chegar ao fim', () => {
    let data = withVisit(emptyProgress(), 'logica-05', 5, 8);
    expect(resumeIndex(data.lessons['logica-05'], 8)).toBe(4);
    data = withVisit(data, 'logica-05', 8, 8);
    data = withVisit(data, 'logica-05', 3, 8); // voltou para rever: continua concluída
    expect(data.lessons['logica-05']).toEqual({ step: 3, total: 8, done: true });
    expect(resumeIndex(data.lessons['logica-05'], 8)).toBe(0); // concluída reabre no passo 1
  });

  it('não passa do último passo se a lição encolheu', () => {
    expect(resumeIndex({ step: 9, total: 9, done: false }, 8)).toBe(7);
  });
});

describe('leitura do que está salvo', () => {
  it('descarta JSON quebrado, versão desconhecida e campos com tipo errado', () => {
    expect(parseProgress('{quebrado')).toEqual(emptyProgress());
    expect(parseProgress('{"version":2,"lang":"py"}')).toEqual(emptyProgress());
    const data = parseProgress(
      JSON.stringify({
        version: 1,
        lang: 'cobol',
        os: 'mac',
        lessons: { 'logica-01': { step: 2, total: 8, done: false }, 'logica-02': { step: 'dois' }, __proto__x: {} },
        reviews: { [KEY]: { lessonId: 'logica-05', step: 3, stage: 9, due: '2026-12-10', since: '2026-12-09' } },
      }),
    );
    expect(data).toEqual({ ...emptyProgress(), os: 'mac', lessons: { 'logica-01': { step: 2, total: 8, done: false } } });
  });
});

describe('ProgressStore', () => {
  let today = new Date(2026, 11, 9, 10);
  const store = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: NOW, useValue: () => today }] });
    const instance = TestBed.inject(ProgressStore);
    instance.load(); // no navegador quem chama é o afterNextRender, depois que a página aparece
    return instance;
  };

  beforeEach(() => {
    localStorage.clear();
    today = new Date(2026, 11, 9, 10);
  });

  it('recarregar a página mantém o progresso', () => {
    const first = store();
    first.visit('logica-05', 4, 8);
    first.addReview('logica-05', 3);
    first.setLang('py');

    const reloaded = store();
    expect(reloaded.lessons()['logica-05']).toEqual({ step: 4, total: 8, done: false });
    expect(reloaded.lang()).toBe('py');
    expect(reloaded.due()).toEqual([]);

    today = new Date(2026, 11, 10, 8); // dia seguinte
    expect(store().due().map((item) => item.step)).toEqual([3]);
  });

  it('com duas abas abertas, a gravação de uma não apaga a da outra', () => {
    const lessonTab = store();
    const reviewsTab = store(); // as duas abas leram o progresso ao abrir
    reviewsTab.addReview('logica-05', 3);
    lessonTab.visit('logica-05', 6, 8); // a aba da lição não sabia da revisão nova

    const saved = JSON.parse(localStorage.getItem('labtech.progress')!);
    expect(Object.keys(saved.reviews)).toEqual(['logica-05#3']);
    expect(saved.lessons['logica-05'].step).toBe(6);
  });

  it('traz a linguagem salva pela Fase 2 e apaga a chave antiga', () => {
    localStorage.setItem('labtech.codeLang', 'java');
    expect(store().lang()).toBe('java');
    expect(localStorage.getItem('labtech.codeLang')).toBeNull();
    expect(JSON.parse(localStorage.getItem('labtech.progress')!).lang).toBe('java');
  });
});
