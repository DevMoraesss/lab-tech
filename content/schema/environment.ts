// Formato de content/ambiente.json: a tela "Preparar o ambiente" (/ambiente).
// Cada parte muda conforme o sistema (OsKey) e a ferramenta (ToolKey) escolhidos.

export type OsKey = 'win' | 'mac' | 'linux';
export type ToolKey = 'base' | 'py' | 'cs' | 'ts' | 'java' | 'cpp';

export interface InstallStep {
  t: string;      // título do passo
  cmds: string[]; // comandos para digitar no terminal (pode ser vazio)
  note: string;   // explicação depois dos comandos (pode ser vazia)
}

export interface HelloProgram {
  file: string;                   // nome do arquivo, ex.: "main.py"
  code: string[];                 // uma string por linha
  run: Record<OsKey, string[]>;   // comandos para rodar, por sistema
  note: string;
}

export interface Pipeline {
  kind: string;               // ex.: "INTERPRETADA"
  typing: string;
  theory: string;
  steps: [string, string][];  // [nome, o que faz], do código até a CPU
}

export interface EnvironmentContent {
  checkedAt: string;          // data da última conferência dos comandos (AAAA-MM-DD)
  os: [OsKey, string][];      // [chave, rótulo], na ordem dos botões
  tools: [ToolKey, string][];
  install: Record<ToolKey, Record<OsKey, InstallStep[]>>;
  hello: Record<ToolKey, HelloProgram>;
  pipeline: Record<ToolKey, Pipeline>;
  troubleshooting: Record<ToolKey, [string, string][]>; // [sintoma, o que fazer]
}
