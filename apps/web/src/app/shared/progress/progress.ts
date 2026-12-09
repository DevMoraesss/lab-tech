// Progresso do aluno sem login (Fase 3): o formato salvo no navegador e as contas da revisão espaçada.
// Só funções puras (sem localStorage e sem relógio), para os testes controlarem tudo. Quem grava é o ProgressStore.
import type { OsKey } from '@content/schema/environment';
import type { CodeLang } from '@content/schema/lesson';

/** Revisões em D+1, D+3, D+7 e D+30, contando do dia em que a pergunta entrou na fila. */
export const REVIEW_DAYS = [1, 3, 7, 30] as const;
/** Etapa depois da última revisão: a pergunta está "dominada" e sai da fila. */
export const MASTERED = REVIEW_DAYS.length;

export interface LessonProgress {
  step: number; // último passo visto (1 = primeiro)
  total: number; // quantos passos a lição tinha quando foi vista
  done: boolean; // já chegou ao último passo alguma vez
}

export interface ReviewItem {
  lessonId: string;
  step: number; // passo do teste rápido (1 = primeiro)
  stage: number; // 0 a 3 = a próxima revisão é a D+1, D+3, D+7 ou D+30; 4 = dominada
  due: string | null; // dia da próxima revisão (AAAA-MM-DD); null quando dominada
  since: string; // dia em que entrou na fila
}

export interface ProgressData {
  version: 1;
  lang: CodeLang | null; // linguagem do painel de código
  os: OsKey | null; // sistema escolhido em /ambiente
  lessons: Record<string, LessonProgress>; // por id da lição
  reviews: Record<string, ReviewItem>; // por reviewKey ("logica-05#3")
}

export const CODE_LANGS: CodeLang[] = ['pseudo', 'cs', 'py', 'cpp', 'ts', 'java'];
const OS_KEYS: OsKey[] = ['win', 'mac', 'linux'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const LESSON_ID = /^[a-z0-9-]+$/; // também barra chaves como "__proto__" vindas do armazenamento

export function emptyProgress(): ProgressData {
  return { version: 1, lang: null, os: null, lessons: {}, reviews: {} };
}

export function reviewKey(lessonId: string, step: number): string {
  return `${lessonId}#${step}`;
}

// ---------- dias (AAAA-MM-DD, no fuso do aluno) ----------

/** O dia de uma data no relógio do aluno, ex.: "2026-12-09". */
export function dayKey(date: Date): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

function dayToUtc(day: string): number {
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
}

/** Soma dias no calendário (conta em UTC, então horário de verão não pula nem repete dia). */
export function addDays(day: string, days: number): string {
  const date = new Date(dayToUtc(day) + days * 86_400_000);
  return [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

export function daysBetween(from: string, to: string): number {
  return Math.round((dayToUtc(to) - dayToUtc(from)) / 86_400_000);
}

/** "hoje", "amanhã" ou "em 3 dias". */
export function relativeDay(day: string, today: string): string {
  const days = daysBetween(today, day);
  if (days <= 0) return 'hoje';
  return days === 1 ? 'amanhã' : `em ${days} dias`;
}

/** "10/12", para mostrar ao aluno. */
export function shortDate(day: string): string {
  const [, month, date] = day.split('-');
  return `${date}/${month}`;
}

// ---------- leitura do que está salvo ----------

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1;

/**
 * Lê o JSON salvo no navegador. Qualquer coisa estranha (JSON quebrado, versão desconhecida, campo com
 * tipo errado) é descartada: no pior caso o aluno recomeça do zero, mas a página nunca quebra.
 */
export function parseProgress(raw: string | null): ProgressData {
  const data = emptyProgress();
  let value: unknown;
  try {
    value = raw ? JSON.parse(raw) : null;
  } catch {
    return data;
  }
  if (!isObject(value) || value['version'] !== 1) return data;

  if (CODE_LANGS.includes(value['lang'] as CodeLang)) data.lang = value['lang'] as CodeLang;
  if (OS_KEYS.includes(value['os'] as OsKey)) data.os = value['os'] as OsKey;

  for (const [id, item] of Object.entries(isObject(value['lessons']) ? value['lessons'] : {})) {
    if (!LESSON_ID.test(id) || !isObject(item)) continue;
    const { step, total, done } = item;
    if (isCount(step) && isCount(total) && step <= total && typeof done === 'boolean') {
      data.lessons[id] = { step, total, done };
    }
  }

  for (const [key, item] of Object.entries(isObject(value['reviews']) ? value['reviews'] : {})) {
    if (!isObject(item)) continue;
    const { lessonId, step, stage, due, since } = item;
    const validStage = Number.isInteger(stage) && (stage as number) >= 0 && (stage as number) <= MASTERED;
    const validDue = stage === MASTERED ? due === null : typeof due === 'string' && DAY.test(due);
    if (
      typeof lessonId === 'string' && LESSON_ID.test(lessonId) && isCount(step) && key === reviewKey(lessonId, step) &&
      validStage && validDue && typeof since === 'string' && DAY.test(since)
    ) {
      data.reviews[key] = { lessonId, step, stage: stage as number, due: due as string | null, since };
    }
  }
  return data;
}

// ---------- mudanças (cada uma devolve um objeto novo, ou o mesmo quando nada muda) ----------

/** O aluno viu o passo `step` de `total`: guarda onde parou e se chegou ao fim. */
export function withVisit(data: ProgressData, lessonId: string, step: number, total: number): ProgressData {
  const old = data.lessons[lessonId];
  const done = (old?.done ?? false) || step === total;
  if (old && old.step === step && old.total === total && old.done === done) return data;
  return { ...data, lessons: { ...data.lessons, [lessonId]: { step, total, done } } };
}

/** O aluno abriu a resposta do teste rápido: a pergunta entra na fila para amanhã (D+1). Se já está, nada muda. */
export function withReview(data: ProgressData, lessonId: string, step: number, today: string): ProgressData {
  const key = reviewKey(lessonId, step);
  if (data.reviews[key]) return data;
  const item: ReviewItem = { lessonId, step, stage: 0, due: addDays(today, REVIEW_DAYS[0]), since: today };
  return { ...data, reviews: { ...data.reviews, [key]: item } };
}

/** Quantos dias até a próxima revisão se o aluno lembrar, ou null se lembrar agora a deixa dominada. */
export function daysIfRemembered(stage: number): number | null {
  return stage + 1 >= MASTERED ? null : REVIEW_DAYS[stage + 1] - REVIEW_DAYS[stage];
}

/**
 * Resposta na aba Provas. "Lembrei" sobe uma etapa: a próxima revisão fica a mesma distância que teria no
 * calendário original (D+1 → D+3 = 2 dias, D+3 → D+7 = 4, D+7 → D+30 = 23), contada de hoje, para quem
 * revisa atrasado não receber a próxima já vencida. Depois da D+30, a pergunta está dominada.
 * "Não lembrei" volta para a D+1: revisão amanhã.
 */
export function withAnswer(data: ProgressData, key: string, remembered: boolean, today: string): ProgressData {
  const item = data.reviews[key];
  if (!item || item.due === null) return data;
  let next: ReviewItem;
  if (!remembered) {
    next = { ...item, stage: 0, due: addDays(today, REVIEW_DAYS[0]) };
  } else {
    const days = daysIfRemembered(item.stage);
    next = days === null ? { ...item, stage: MASTERED, due: null } : { ...item, stage: item.stage + 1, due: addDays(today, days) };
  }
  return { ...data, reviews: { ...data.reviews, [key]: next } };
}

/** Tira uma pergunta da fila (ex.: a lição ou o passo deixou de existir no conteúdo). */
export function withoutReview(data: ProgressData, key: string): ProgressData {
  if (!data.reviews[key]) return data;
  const reviews = { ...data.reviews };
  delete reviews[key];
  return { ...data, reviews };
}

// ---------- consultas ----------

/** Revisões vencidas até hoje, das mais atrasadas para as mais novas. */
export function dueReviews(data: ProgressData, today: string): ReviewItem[] {
  return Object.values(data.reviews)
    .filter((item) => item.due !== null && item.due <= today)
    .sort((a, b) => a.due!.localeCompare(b.due!) || a.lessonId.localeCompare(b.lessonId) || a.step - b.step);
}

/** O próximo dia com revisão depois de hoje e quantas perguntas vencem nele. */
export function nextReview(data: ProgressData, today: string): { day: string; count: number } | null {
  const days = Object.values(data.reviews)
    .map((item) => item.due)
    .filter((due): due is string => due !== null && due > today)
    .sort();
  return days.length ? { day: days[0], count: days.filter((day) => day === days[0]).length } : null;
}

/** Em que passo (índice, 0 = primeiro) a lição reabre: onde o aluno parou; lição concluída recomeça do início. */
export function resumeIndex(progress: LessonProgress | undefined, total: number): number {
  if (!progress || progress.done) return 0;
  return Math.min(Math.max(progress.step - 1, 0), total - 1);
}

/** Selo de uma lição na trilha: "Concluída" ou "Parou no passo 3 de 8" (null = ainda não aberta). */
export function lessonStatus(progress: LessonProgress | undefined): { label: string; done: boolean } | null {
  if (!progress) return null;
  return progress.done ? { label: 'Concluída', done: true } : { label: `Parou no passo ${progress.step} de ${progress.total}`, done: false };
}

/** O que o teste rápido diz depois de mostrar a resposta. */
export function reviewNote(item: ReviewItem, today: string): string {
  if (item.due === null) return 'Você já domina esta pergunta: ela saiu das revisões.';
  return `Está nas suas revisões: volta ${relativeDay(item.due, today)}, na aba Provas.`;
}
