// Valida o conteúdo em content/: JSON, índice, trilhas e cada lição contra o formato de content/schema/lesson.ts
// (campos e tipos, nós da cena, caminhos do pacote, balões e linhas de código destacadas).
// Uso: node tools/content-check.mjs [pasta-do-conteudo]  (padrão: content)
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const contentDir = resolve(process.argv[2] ?? 'content');
const lessonsDir = join(contentDir, 'lessons');
const errors = [];

const LANGS = ['pseudo', 'cs', 'py', 'cpp', 'ts', 'java'];
const BUBBLE_WIDTH = 220; // largura do balão "dentro do pacote" na cena (mesma do LessonPlayer)

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    errors.push(`${path}: JSON inválido (${error.message})`);
    return null;
  }
}

function findDuplicates(values) {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
}

// Tipos de campo: cada um sabe se conferir e dizer o que esperava.
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = { check: (value) => typeof value === 'string' && value.trim() !== '', label: 'um texto não vazio' };
const number = { check: (value) => typeof value === 'number' && Number.isFinite(value), label: 'um número' };
const order = { check: (value) => Number.isInteger(value) && value >= 1, label: 'um inteiro a partir de 1' };
const color = { check: (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value), label: 'uma cor #rrggbb' };
const list = { check: Array.isArray, label: 'uma lista' };
const object = { check: isObject, label: 'um objeto' };
const objectOrNull = { check: (value) => value === null || isObject(value), label: 'um objeto ou null' };
const packetKind = { check: (value) => ['req', 'res', null].includes(value), label: '"req", "res" ou null' };

const LESSON_FIELDS = {
  id: text, trackCode: text, trackName: text, order, title: text, subtitle: text, level: text,
  legend: object, scene: object, code: objectOrNull, steps: list,
};
const NODE_FIELDS = { id: text, name: text, x: number, y: number, height: number, colors: object };
const STEP_FIELDS = {
  short: text, title: text, tag: text, kind: packetKind, path: list, focus: list, bubble: objectOrNull,
  metrics: list, text, analogy: text, keyIdea: text, terms: list, quiz: object, debug: object, highlight: object,
};

// Confere se `value` é um objeto com exatamente os campos de `fields`, cada um do tipo certo.
// Campo a mais também é erro: pega nome digitado errado (ex.: "keyidea").
function checkFields(report, where, value, fields) {
  if (!isObject(value)) {
    report(`${where} precisa ser um objeto`);
    return false;
  }
  for (const key of Object.keys(value).filter((key) => !(key in fields))) {
    report(`${where}: campo desconhecido "${key}"`);
  }
  for (const [key, type] of Object.entries(fields)) {
    if (!(key in value)) report(`${where}: falta o campo "${key}"`);
    else if (!type.check(value[key])) report(`${where}.${key} precisa ser ${type.label}`);
  }
  return true;
}

const linkKey = (a, b) => [a, b].sort().join('|');

function checkScene(report, scene) {
  const nodeIds = new Set();
  const links = new Set();
  if (!checkFields(report, 'scene', scene, { width: number, height: number, nodes: list, links: list })) {
    return { nodeIds, links };
  }
  scene.nodes.forEach((node, i) => {
    const where = `scene.nodes[${i}]`;
    if (!checkFields(report, where, node, NODE_FIELDS)) return;
    checkFields(report, `${where}.colors`, node.colors, { top: color, left: color, right: color });
    if (nodeIds.has(node.id)) report(`${where}: id de nó repetido "${node.id}"`);
    nodeIds.add(node.id);
    if (node.x < 0 || node.x > scene.width || node.y < 0 || node.y > scene.height) {
      report(`${where} ("${node.id}") está fora da cena de ${scene.width} x ${scene.height}`);
    }
  });
  scene.links.forEach((link, i) => {
    if (!Array.isArray(link) || link.length !== 2) {
      report(`scene.links[${i}] precisa ser um par de ids de nós`);
      return;
    }
    for (const nodeId of link.filter((nodeId) => !nodeIds.has(nodeId))) {
      report(`scene.links[${i}] cita o nó "${nodeId}", que não existe`);
    }
    links.add(linkKey(...link));
  });
  return { nodeIds, links };
}

// Quantas linhas cada linguagem tem (para conferir os destaques dos passos).
function checkCode(report, code) {
  const lineCount = {};
  if (code === null) return lineCount;
  for (const [lang, lines] of Object.entries(code)) {
    if (!LANGS.includes(lang)) report(`code: linguagem desconhecida "${lang}" (use ${LANGS.join(', ')})`);
    else if (!Array.isArray(lines) || lines.length === 0 || !lines.every((line) => typeof line === 'string')) {
      report(`code.${lang} precisa ser uma lista de linhas (textos)`);
    } else lineCount[lang] = lines.length;
  }
  return lineCount;
}

function checkStep(report, where, step, scene, nodeIds, links, lineCount) {
  for (const field of ['path', 'focus']) {
    for (const nodeId of step[field].filter((nodeId) => !nodeIds.has(nodeId))) {
      report(`${where}: ${field} cita o nó "${nodeId}", que não existe`);
    }
  }

  // O pacote anda pelo path, sempre por cima de uma linha da cena.
  if (step.path.length === 1) report(`${where}: path com um nó só (o pacote precisa de pelo menos dois)`);
  step.path.slice(1).forEach((to, k) => {
    const from = step.path[k];
    if (nodeIds.has(from) && nodeIds.has(to) && !links.has(linkKey(from, to))) {
      report(`${where}: o pacote vai de "${from}" a "${to}", mas não há linha entre eles em scene.links`);
    }
  });
  if (step.path.length > 0 && step.kind === null) report(`${where}: tem path, então kind precisa ser "req" ou "res"`);
  if (step.path.length === 0 && step.kind !== null) report(`${where}: kind "${step.kind}" sem path (o pacote não tem por onde andar)`);
  if (step.path.length === 0 && step.focus.length === 0) report(`${where}: sem path nem focus, nada fica em destaque na cena`);

  if (step.bubble !== null && checkFields(report, `${where}.bubble`, step.bubble, { text, x: number, y: number, bg: color })) {
    const { x, y } = step.bubble;
    if (x < 0 || x + BUBBLE_WIDTH > scene.width || y < 0 || y > scene.height) {
      report(`${where}: o balão em (${x}, ${y}) sai da cena (ele tem ${BUBBLE_WIDTH} de largura)`);
    }
  }
  step.metrics.forEach((metric, k) => checkFields(report, `${where}.metrics[${k}]`, metric, { label: text, value: text }));
  step.terms.forEach((term, k) => checkFields(report, `${where}.terms[${k}]`, term, { en: text, pt: text }));
  checkFields(report, `${where}.quiz`, step.quiz, { question: text, answer: text });
  checkFields(report, `${where}.debug`, step.debug, { symptom: text, howToInvestigate: text });

  for (const [lang, lines] of Object.entries(step.highlight)) {
    if (!(lang in lineCount)) {
      report(`${where}: highlight.${lang}, mas a lição não tem código em ${lang}`);
    } else if (!Array.isArray(lines)) {
      report(`${where}: highlight.${lang} precisa ser uma lista de números de linha`);
    } else {
      for (const line of lines.filter((line) => !Number.isInteger(line) || line < 1 || line > lineCount[lang])) {
        report(`${where}: highlight.${lang} destaca a linha ${line}, mas o código em ${lang} tem ${lineCount[lang]} linhas`);
      }
    }
  }
}

function checkLesson(id, lesson) {
  const report = (message) => errors.push(`lessons/${id}.json: ${message}`);
  if (!checkFields(report, 'lição', lesson, LESSON_FIELDS)) return;
  if (isObject(lesson.legend)) checkFields(report, 'legend', lesson.legend, { request: text, response: text });
  if (!isObject(lesson.scene) || !Array.isArray(lesson.steps)) return;

  const { nodeIds, links } = checkScene(report, lesson.scene);
  const lineCount = checkCode(report, lesson.code);
  if (lesson.steps.length === 0) report('a lição não tem passos');

  // Os 4 cards do topo trocam de valor a cada passo, então todos os passos têm o mesmo número de métricas.
  const metricCounts = new Set();
  lesson.steps.forEach((step, i) => {
    const where = `passo ${i + 1}`;
    if (!checkFields(report, where, step, STEP_FIELDS)) return;
    if ([step.path, step.focus, step.metrics, step.terms].some((value) => !Array.isArray(value))) return;
    if (!isObject(step.highlight) || !isObject(step.quiz) || !isObject(step.debug)) return;
    metricCounts.add(step.metrics.length);
    checkStep(report, where, step, lesson.scene, nodeIds, links, lineCount);
  });
  if (metricCounts.size > 1) {
    report(`os passos têm quantidades diferentes de métricas (${[...metricCounts].join(', ')}); use o mesmo número em todos`);
  }
}

for (const file of ['tracks.json', 'metodo.json', 'ambiente.json']) {
  readJson(join(contentDir, file));
}

const index = readJson(join(lessonsDir, 'index.json')) ?? [];
const tracks = readJson(join(contentDir, 'tracks.json'));
const lessonFiles = readdirSync(lessonsDir)
  .filter((file) => file.endsWith('.json') && file !== 'index.json')
  .map((file) => file.replace(/\.json$/, ''));

index.forEach((entry, i) => {
  checkFields((message) => errors.push(`lessons/index.json: ${message}`), `item ${i + 1}`, entry, {
    id: text, trackCode: text, order, title: text, shortTitle: text,
  });
});

const indexIds = index.map((entry) => entry.id);
for (const id of findDuplicates(indexIds)) {
  errors.push(`lessons/index.json: id repetido "${id}"`);
}
for (const id of indexIds.filter((id) => !lessonFiles.includes(id))) {
  errors.push(`lessons/index.json: "${id}" não tem arquivo lessons/${id}.json`);
}
for (const id of lessonFiles.filter((id) => !indexIds.includes(id))) {
  errors.push(`lessons/${id}.json: a lição não está em lessons/index.json`);
}

const allTracks = tracks ? tracks.stages.flatMap((stage) => stage.tracks) : [];

for (const id of lessonFiles) {
  const lesson = readJson(join(lessonsDir, `${id}.json`));
  if (!lesson) continue;
  if (lesson.id !== id) {
    errors.push(`lessons/${id}.json: o campo id é "${lesson.id}", mas o arquivo se chama ${id}.json`);
  }
  // O índice repete alguns campos da lição (para a lista não precisar abrir cada arquivo): têm de bater.
  const entry = index.find((item) => item.id === id);
  if (entry) {
    for (const field of ['trackCode', 'order', 'title']) {
      if (entry[field] !== lesson[field]) {
        errors.push(`lessons/${id}.json: ${field} é "${lesson[field]}", mas o index.json diz "${entry[field]}"`);
      }
    }
  }
  const track = allTracks.find((item) => item.code === lesson.trackCode);
  if (track && lesson.trackName !== track.title) {
    errors.push(`lessons/${id}.json: trackName é "${lesson.trackName}", mas a trilha ${track.code} se chama "${track.title}"`);
  }
  checkLesson(id, lesson);
}

if (tracks) {
  for (const code of findDuplicates(allTracks.map((track) => track.code))) {
    errors.push(`tracks.json: código de trilha repetido "${code}"`);
  }
  for (const track of allTracks) {
    track.lessons.forEach((lessonId, position) => {
      const entry = index.find((item) => item.id === lessonId);
      if (!entry) {
        errors.push(`tracks.json: a trilha ${track.code} cita "${lessonId}", que não está no index.json`);
      } else if (entry.trackCode !== track.code) {
        errors.push(`tracks.json: "${lessonId}" está na trilha ${track.code}, mas o index.json diz ${entry.trackCode}`);
      } else if (entry.order !== position + 1) {
        errors.push(`tracks.json: "${lessonId}" é a ${position + 1}ª da trilha ${track.code}, mas o index.json diz order ${entry.order}`);
      }
    });
  }
  const trackCodes = allTracks.map((track) => track.code);
  for (const entry of index.filter((item) => !trackCodes.includes(item.trackCode))) {
    errors.push(`lessons/index.json: "${entry.id}" aponta para a trilha ${entry.trackCode}, que não existe`);
  }
}

if (errors.length > 0) {
  console.error(`content:check encontrou ${errors.length} problema(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`content:check ok: ${lessonFiles.length} lições (campos, cena, caminhos e código), índice e trilhas consistentes.`);
