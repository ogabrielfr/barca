// Confere os JSONs editoriais antes de publicar:
// node scripts/validate-data.mjs [elenco.json] [retornos-emprestimo.json]
import { readFileSync } from "node:fs";

const file = process.argv[2] || new URL("../src/data/elenco-2027.json", import.meta.url);
const loansFile = process.argv[3] || new URL("../src/data/retornos-emprestimo-2027.json", import.meta.url);

function readJson(path, label) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    console.error(`${label}: JSON inválido: ${e.message}`);
    process.exit(1);
  }
}

const data = readJson(file, "elenco");
const loans = readJson(loansFile, "retornos de empréstimo");

const errors = [];
const warnings = [];
const HEX = /^#[0-9a-f]{6}$/i;
// Endereço que só abre dentro da rede da empresa (ex.: https://publicador.intranet/...).
const INTERNAL = /^https:\/\/[^/.]+(\.intranet|\.local)?(\/|$)|\.intranet(\/|$)/i;
const posIds = new Set((data.posicoes || []).map((p) => p.id));

if ((data.decisoes || []).length !== 4) errors.push("'decisoes' precisa ter exatamente 4 opções.");
for (const d of data.decisoes || []) if (!HEX.test(d.cor)) errors.push(`Decisão '${d.id}' sem cor hexadecimal (#rrggbb).`);
if (!Array.isArray(data.times) || !data.times.length) errors.push("'times' está vazio.");

const teamIds = new Set();
const namesByTeam = new Map();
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
  namesByTeam.set(t.id, names);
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
      else if (INTERNAL.test(p.url_imagem)) errors.push(`${tag}: url_imagem de ${p.nome} aponta para endereço interno; use o link público da foto.`);
    }
  }
}

// Voltam de empréstimo: mesmo time do elenco, posição conhecida e nome que não repete no time.
const norm = (v) =>
  String(v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const SINGULAR = { goleiros: "Goleiro", laterais: "Lateral", zagueiros: "Zagueiro", "meio-campistas": "Meio-campista", atacantes: "Atacante" };
const posKeys = new Set();
for (const p of data.posicoes || []) for (const v of [p.id, p.label, p.sigla, p.singular, SINGULAR[p.id]]) if (v) posKeys.add(norm(v));
let loanTotal = 0;
let loanTeams = 0;
if (!Array.isArray(loans.times)) errors.push("retornos de empréstimo: 'times' precisa ser uma lista.");
for (const t of loans.times || []) {
  const tag = `${t.nome || t.id || "(time sem id)"} (empréstimos)`;
  const list = t["voltam-de-emprestimo"];
  if (!Array.isArray(list)) {
    errors.push(`${tag}: 'voltam-de-emprestimo' precisa ser uma lista (vazia, se ninguém volta).`);
    continue;
  }
  const names = namesByTeam.get(t.id);
  if (!names) {
    errors.push(`${tag}: id '${t.id}' não existe no elenco; esses jogadores não apareceriam.`);
    continue;
  }
  if (list.length) loanTeams++;
  for (const p of list) {
    loanTotal++;
    if (!p.nome) {
      errors.push(`${tag}: jogador sem 'nome'.`);
      continue;
    }
    const key = String(p.nome).toLowerCase();
    if (names.has(key)) errors.push(`${tag}: '${p.nome}' já está no elenco do time ou repete na lista.`);
    names.add(key);
    if (!posKeys.has(norm(p.posicao)))
      errors.push(`${tag}: posição '${p.posicao ?? ""}' de ${p.nome} não existe (use Goleiro, Lateral, Zagueiro, Meio-campista ou Atacante).`);
    if (p.idade === null || p.idade === undefined || p.idade === "") noAge++;
    else if (!Number.isInteger(p.idade) || p.idade < 14 || p.idade > 50) errors.push(`${tag}: idade estranha para ${p.nome}: ${p.idade}`);
    if (!p.url_imagem) noPhoto++;
    else if (!/^https:\/\//.test(p.url_imagem)) errors.push(`${tag}: url_imagem de ${p.nome} deve começar com https://`);
    else if (INTERNAL.test(p.url_imagem)) errors.push(`${tag}: url_imagem de ${p.nome} aponta para endereço interno; use o link público da foto.`);
    if (!p.emprestado_a) warnings.push(`${tag}: ${p.nome} sem 'emprestado_a'.`);
  }
}

console.log(`${(data.times || []).length} times, ${total} jogadores no elenco e ${loanTotal} voltando de empréstimo (${loanTeams} times), ${noAge} sem idade, ${noPhoto} sem foto.`);
if (!data.assets?.coverImage) warnings.push("assets.coverImage vazio: a capa usa a ilustração provisória.");
if (!data.shareUrl) warnings.push("shareUrl vazio: o botão do Facebook fica oculto e o link não entra nas mensagens.");
const teamWarnings = warnings.filter((w) => w.includes("url_escudo")).length;
for (const w of warnings.filter((w) => !w.includes("url_escudo"))) console.warn(`aviso: ${w}`);
if (teamWarnings) console.warn(`aviso: ${teamWarnings} times sem url_escudo (aparece a sigla).`);
for (const e of errors) console.error(`erro: ${e}`);
process.exit(errors.length ? 1 : 0);
