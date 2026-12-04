// Confere o JSON editorial antes de publicar: node scripts/validate-data.mjs [arquivo]
import { readFileSync } from "node:fs";

const file = process.argv[2] || new URL("../src/data/elenco-2027.json", import.meta.url);
let data;
try {
  data = JSON.parse(readFileSync(file, "utf8"));
} catch (e) {
  console.error(`JSON inválido: ${e.message}`);
  process.exit(1);
}

const errors = [];
const warnings = [];
const HEX = /^#[0-9a-f]{6}$/i;
const posIds = new Set((data.posicoes || []).map((p) => p.id));

if ((data.decisoes || []).length !== 4) errors.push("'decisoes' precisa ter exatamente 4 opções.");
for (const d of data.decisoes || []) if (!HEX.test(d.cor)) errors.push(`Decisão '${d.id}' sem cor hexadecimal (#rrggbb).`);
if (!Array.isArray(data.times) || !data.times.length) errors.push("'times' está vazio.");

const teamIds = new Set();
let total = 0;
let noAge = 0;
let noPhoto = 0;
for (const t of data.times || []) {
  const tag = t.nome || "(time sem nome)";
  if (!t.nome) errors.push("Há um time sem 'nome'.");
  if (t.id && teamIds.has(t.id)) errors.push(`Id de time repetido: ${t.id}`);
  teamIds.add(t.id);
  if (!HEX.test(t.cores?.primaria || "") || !HEX.test(t.cores?.secundaria || ""))
    warnings.push(`${tag}: cores devem estar em #rrggbb.`);
  if (!t.url_escudo) warnings.push(`${tag}: sem url_escudo (aparece a sigla).`);
  const names = new Set();
  for (const [pos, list] of Object.entries(t.elenco || {})) {
    if (!posIds.has(pos)) errors.push(`${tag}: posição '${pos}' não existe em 'posicoes'.`);
    for (const p of list) {
      total++;
      if (!p.nome) errors.push(`${tag}/${pos}: jogador sem 'nome'.`);
      const key = String(p.nome).toLowerCase();
      if (names.has(key)) errors.push(`${tag}: nome repetido '${p.nome}' (diferencie, ex.: "Danilo Pereira").`);
      names.add(key);
      if (p.idade === null || p.idade === undefined || p.idade === "") noAge++;
      else if (!Number.isInteger(p.idade) || p.idade < 14 || p.idade > 50) errors.push(`${tag}: idade estranha para ${p.nome}: ${p.idade}`);
      if (!p.url_imagem) noPhoto++;
      else if (!/^https:\/\//.test(p.url_imagem)) errors.push(`${tag}: url_imagem de ${p.nome} deve começar com https://`);
    }
  }
}

console.log(`${(data.times || []).length} times, ${total} jogadores, ${noAge} sem idade, ${noPhoto} sem foto.`);
if (!data.assets?.coverImage) warnings.push("assets.coverImage vazio: a capa usa a ilustração provisória.");
if (!data.shareUrl) warnings.push("shareUrl vazio: o botão do Facebook fica oculto e o link não entra nas mensagens.");
const teamWarnings = warnings.filter((w) => w.includes("url_escudo")).length;
for (const w of warnings.filter((w) => !w.includes("url_escudo"))) console.warn(`aviso: ${w}`);
if (teamWarnings) console.warn(`aviso: ${teamWarnings} times sem url_escudo (aparece a sigla).`);
for (const e of errors) console.error(`erro: ${e}`);
process.exit(errors.length ? 1 : 0);
