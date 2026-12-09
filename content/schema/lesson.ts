// Formato de uma lição. Os arquivos em content/lessons/*.json seguem este tipo.
// Toda lição nova = um JSON novo. Nenhum componente novo deve ser necessário.

export type CodeLang = 'pseudo' | 'cs' | 'py' | 'cpp' | 'ts' | 'java';
export type PacketKind = 'req' | 'res' | null; // req = laranja (pedido/dado), res = verde (resposta/resultado)

export interface LessonIndexEntry {
  id: string;          // ex.: "logica-05"
  trackCode: string;   // ex.: "LOG" (ver content/tracks.json)
  order: number;       // posição dentro da trilha (1..n)
  title: string;
  shortTitle: string;  // título curto da lista de lições da trilha, ex.: "Decisões: se e senão"
}

export interface Lesson {
  id: string;
  trackCode: string;
  trackName: string;
  order: number;
  title: string;       // a pergunta-gancho da lição
  subtitle: string;
  level: string;       // selo de nível no cabeçalho, ex.: "Iniciante"
  legend: { request: string; response: string }; // texto da legenda das cores do pacote
  scene: Scene;
  code: Partial<Record<CodeLang, string[]>> | null; // uma string por linha; null = lição sem painel de código
  steps: Step[];
}

export interface Scene {
  width: number;   // sistema de coordenadas da cena (680 x 430). Use como viewBox do SVG.
  height: number;
  nodes: SceneNode[];
  links: [string, string][]; // pares de ids de nós ligados por uma linha
}

export interface SceneNode {
  id: string;
  name: string;        // rótulo mostrado embaixo do bloco
  x: number;           // centro da face de cima do bloco isométrico (ponto por onde o pacote passa)
  y: number;
  height: number;      // altura da lateral do bloco (o bloco base tem 120 x (70 + height) no desenho original)
  colors: { top: string; left: string; right: string };
}

export interface Step {
  short: string;       // rótulo curto do passo no stepper
  title: string;
  tag: string;         // ex.: "REQUISIÇÃO", "DECISÃO", "ERRO"
  kind: PacketKind;    // cor do pacote e das linhas ativas
  path: string[];      // ids dos nós por onde o pacote anda, em ordem (vazio = sem pacote)
  focus: string[];     // nós em destaque quando não há caminho (vários = destacar tudo)
  bubble: { text: string; x: number; y: number; bg: string } | null; // balão "dentro do pacote"
  metrics: { label: string; value: string }[]; // os 4 cards do topo (variáveis, destino, protocolo...)
  text: string;        // explicação do passo
  analogy: string;
  keyIdea: string;
  terms: { en: string; pt: string }[];   // vocabulário EN → PT
  quiz: { question: string; answer: string }; // teste "sem olhar" (resposta escondida até o clique)
  debug: { symptom: string; howToInvestigate: string }; // quadro "Pense como dev · Se quebrar aqui"
  highlight: Partial<Record<CodeLang, number[]>>;     // linhas (1-based) destacadas por linguagem neste passo
}
