// Formato de content/metodo.json: a tela "Pense como dev" (/metodo).

export interface MethodStep {
  name: string;   // ex.: "Entender"
  what: string;   // o que se faz neste passo
}

export interface MethodMode {
  label: string;   // ex.: "Criar algo novo"
  hint: string;
  example: string; // o exemplo resolvido, ex.: botão “Favoritar lição”
  q: string[];     // a pergunta de cada um dos 6 passos
  ex: string[];    // a resposta do exemplo em cada um dos 6 passos
}

export interface MethodContent {
  steps: MethodStep[];
  modes: Record<string, MethodMode>; // criar, alterar, debugar (a ordem do JSON é a ordem das abas)
  followTheData: { q: string; d: string }[];
  goldenRules: { t: string; d: string }[];
}
