// Cores fixas das telas (tokens de styles.scss), na ordem em que aparecem no canvas de design.

// Os 6 passos do método: Entender, Quebrar, Planejar, Fazer, Verificar, Melhorar.
export const METHOD_STEP_COLORS = [
  'var(--yellow)',
  'var(--blue)',
  'var(--lilac)',
  'var(--ok-soft)',
  'var(--peach)',
  'var(--teal)',
] as const;

// As 5 partes de cada lição: Gancho, Ver, Entender, Fazer, Lembrar.
export const LESSON_CYCLE_COLORS = [
  'var(--yellow)',
  'var(--ok-soft)',
  'var(--blue)',
  'var(--lilac)',
  'var(--peach)',
] as const;

// Selo do tipo de passo da lição (COMEÇO, ENTRADA, ERRO...). No canvas, cada lição tinha o seu mapa, com
// conflitos (TESTE era azul numa e rosa em outra); aqui fica um só, com a cor mais usada de cada selo.
// Selo que não está na lista usa a cor do pacote do passo: laranja-claro (pedido), verde-claro (resposta)
// ou amarelo (sem pacote).
const STEP_TAG_COLORS: Record<string, string> = {
  COMEÇO: 'var(--yellow)',
  PRECEDÊNCIA: 'var(--req-soft)',
  PROCESSAMENTO: 'var(--lilac)',
  REPETIÇÃO: 'var(--lilac)',
  DEFINIÇÃO: 'var(--lilac)',
  LÓGICA: 'var(--lilac)',
  RESUMO: 'var(--lilac)',
  TIPO: 'var(--blue-soft)',
  VARIÁVEL: 'var(--blue-soft)',
  INCREMENTO: 'var(--blue-soft)',
  OPERADOR: 'var(--blue-soft)',
  REUSO: 'var(--blue-soft)',
  TESTE: 'var(--err-soft)',
  ERRO: 'var(--err-soft)',
  ESCOPO: 'var(--err-soft)',
  'BOA PRÁTICA': 'var(--teal)',
  MÉTODO: 'var(--pink)',
};

export function stepTagColor(tag: string, kind: 'req' | 'res' | null): string {
  const byKind = { req: 'var(--req-soft)', res: 'var(--res-soft)' } as const;
  return STEP_TAG_COLORS[tag] ?? (kind ? byKind[kind] : 'var(--yellow)');
}
