// Valida o conteúdo em content/ (Fase 0: estrutura e ids).
// A checagem completa (schema, nós da cena, caminhos e linhas destacadas) entra na Fase 2.
// Uso: node tools/content-check.mjs [pasta-do-conteudo]  (padrão: content)
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const contentDir = resolve(process.argv[2] ?? 'content');
const lessonsDir = join(contentDir, 'lessons');
const errors = [];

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

for (const file of ['tracks.json', 'metodo.json', 'ambiente.json']) {
  readJson(join(contentDir, file));
}

const index = readJson(join(lessonsDir, 'index.json')) ?? [];
const tracks = readJson(join(contentDir, 'tracks.json'));
const lessonFiles = readdirSync(lessonsDir)
  .filter((file) => file.endsWith('.json') && file !== 'index.json')
  .map((file) => file.replace(/\.json$/, ''));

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

for (const id of lessonFiles) {
  const lesson = readJson(join(lessonsDir, `${id}.json`));
  if (!lesson) continue;
  if (lesson.id !== id) {
    errors.push(`lessons/${id}.json: o campo id é "${lesson.id}", mas o arquivo se chama ${id}.json`);
  }
  const entry = index.find((item) => item.id === id);
  if (entry && entry.trackCode !== lesson.trackCode) {
    errors.push(`lessons/${id}.json: trilha "${lesson.trackCode}", mas o index.json diz "${entry.trackCode}"`);
  }
}

if (tracks) {
  const allTracks = tracks.stages.flatMap((stage) => stage.tracks);
  for (const code of findDuplicates(allTracks.map((track) => track.code))) {
    errors.push(`tracks.json: código de trilha repetido "${code}"`);
  }
  for (const track of allTracks) {
    for (const lessonId of track.lessons) {
      const entry = index.find((item) => item.id === lessonId);
      if (!entry) {
        errors.push(`tracks.json: a trilha ${track.code} cita "${lessonId}", que não está no index.json`);
      } else if (entry.trackCode !== track.code) {
        errors.push(`tracks.json: "${lessonId}" está na trilha ${track.code}, mas o index.json diz ${entry.trackCode}`);
      }
    }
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

console.log(`content:check ok: ${lessonFiles.length} lições, índice e trilhas consistentes.`);
