// Formato de content/tracks.json: as etapas e trilhas do Início, os 6 passos do método e o ciclo de cada lição.

export interface Track {
  code: string;         // ex.: "LOG"
  title: string;
  description: string;
  color: string | null; // cor própria da trilha (hoje nenhuma usa; vale a cor da etapa)
  lessons: string[];    // ids das lições já prontas, em ordem (ver lessons/index.json)
  complete?: boolean;   // true = a trilha já tem todas as lições planejadas ("trilha completa")
  route?: string;       // tela especial no lugar das lições, ex.: "/ambiente" ("aberta")
}

export interface Stage {
  tag: string;          // ex.: "ETAPA 1", "SEMPRE JUNTO"
  name: string;
  description: string;
  color: string;        // cor do selo da etapa
  tracks: Track[];
}

export interface LessonCycleItem {
  tag: string;          // ex.: "01 · GANCHO"
  title: string;
  description: string;
}

export interface TracksContent {
  stages: Stage[];
  method: string[];     // nomes dos 6 passos do método, em ordem
  lessonCycle: LessonCycleItem[];
}
