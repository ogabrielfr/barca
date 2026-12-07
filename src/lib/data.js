// Normaliza o JSON editorial (src/data/elenco-2027.json ou window.GAME_DATA) e junta a
// lista de quem volta de empréstimo (src/data/retornos-emprestimo-2027.json).
// Campos ausentes recebem padrões; jogadores sem nome são ignorados.

export const DEFAULT_DECISIONS = [
  { id: "fica", label: "Fica", cor: "#1b7a43" },
  { id: "empresta", label: "Empresta", cor: "#9a5600" },
  { id: "vende", label: "Vende", cor: "#0b5bab" },
  { id: "dispensa", label: "Dispensa", cor: "#ac0f2b" },
];

export const DEFAULT_POSITIONS = [
  { id: "goleiros", label: "Goleiros", sigla: "GOL" },
  { id: "laterais", label: "Laterais", sigla: "LAT" },
  { id: "zagueiros", label: "Zagueiros", sigla: "ZAG" },
  { id: "meio-campistas", label: "Meio-campistas", sigla: "MEI" },
  { id: "atacantes", label: "Atacantes", sigla: "ATA" },
];

/** Nome de cada posição no singular, para o cartão de quem volta de empréstimo. */
const SINGULAR = {
  goleiros: "Goleiro",
  laterais: "Lateral",
  zagueiros: "Zagueiro",
  "meio-campistas": "Meio-campista",
  atacantes: "Atacante",
};

/**
 * Jogador emprestado ao time (o clube não é dono dele): só pode ficar ou ser dispensado,
 * que vale como devolução. O elenco marca esses jogadores com obs "Emprestado pelo …"
 * ou, se preferir, com "emprestado": true.
 */
const LOANED_IN = /^emprestad[oa]\b/i;
const LOAN_BLOCKED = new Set(["empresta", "vende"]);

/** O time pode tomar essa decisão sobre esse jogador? */
export function canDecide(player, decisionId) {
  return !(player?.emprestado && LOAN_BLOCKED.has(decisionId));
}

/** Tira restos de marcação vindos da fonte ("</small>", "}}"). */
function cleanText(value) {
  return typeof value === "string" ? value.replace(/<[^>]*>/g, "").replace(/[{}]/g, "").trim() : "";
}

/** Seção extra do elenco, depois das posições. */
export const LOAN_GROUP = { id: "voltam-de-emprestimo", label: "Voltam de empréstimo", sigla: "EMP" };

export function slugify(text) {
  return String(text)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function initials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const HEX = /^#[0-9a-f]{6}$/i;

function normalizeAge(value) {
  return Number.isFinite(Number(value)) && Number(value) > 0 ? Math.round(Number(value)) : null;
}

function photoOf(p) {
  return typeof p?.url_imagem === "string" ? p.url_imagem.trim() : "";
}

/** Acha a posição por id, sigla, rótulo ou singular ("Lateral", "laterais", "LAT"). */
function findPosition(value, positions) {
  const key = slugify(value || "");
  if (!key) return null;
  return (
    positions.find((pos) =>
      [pos.id, pos.label, pos.sigla, pos.singular].some((v) => v && slugify(v) === key)
    ) || null
  );
}

function normalizeTeam(raw, positions, loans) {
  const nome = String(raw?.nome || "").trim();
  if (!nome) return null;
  const id = raw.id ? slugify(raw.id) : slugify(nome);
  const cores = {
    primaria: HEX.test(raw?.cores?.primaria) ? raw.cores.primaria : "#202020",
    secundaria: HEX.test(raw?.cores?.secundaria) ? raw.cores.secundaria : "#ffffff",
  };
  const usedIds = new Set();
  const uniqueId = (p, pname) => {
    let pid = p.id ? slugify(p.id) : slugify(pname);
    let n = 2;
    while (usedIds.has(pid)) pid = `${slugify(pname)}-${n++}`;
    usedIds.add(pid);
    return pid;
  };
  const players = [];
  for (const pos of positions) {
    const list = Array.isArray(raw?.elenco?.[pos.id]) ? raw.elenco[pos.id] : [];
    for (const p of list) {
      const pname = String(p?.nome || "").trim();
      if (!pname) continue;
      const obs = cleanText(p.obs);
      players.push({
        id: uniqueId(p, pname),
        nome: pname,
        idade: normalizeAge(p.idade),
        grupo: pos.id,
        posicao: pos.id,
        foto: photoOf(p),
        obs,
        emprestado: typeof p.emprestado === "boolean" ? p.emprestado : LOANED_IN.test(obs),
      });
    }
  }

  // Voltam de empréstimo: ordenados pela ordem das posições (sem posição, no fim).
  const returning = (Array.isArray(loans) ? loans : [])
    .map((p, i) => {
      const pos = findPosition(p?.posicao, positions);
      return { p, i, rank: pos ? positions.indexOf(pos) : positions.length, pos };
    })
    .sort((a, b) => a.rank - b.rank || a.i - b.i);
  for (const { p, pos } of returning) {
    const pname = String(p?.nome || "").trim();
    if (!pname) continue;
    players.push({
      id: uniqueId(p, pname),
      nome: pname,
      idade: normalizeAge(p.idade),
      grupo: LOAN_GROUP.id,
      posicao: pos ? pos.id : "",
      posicaoLabel: pos ? pos.singular : String(p?.posicao || "").trim(),
      emprestadoA: typeof p.emprestado_a === "string" ? p.emprestado_a.trim() : "",
      foto: photoOf(p),
      obs: "",
      emprestado: false,
    });
  }

  return {
    id,
    nome,
    sigla: String(raw.sigla || nome.slice(0, 3)).toUpperCase().slice(0, 3),
    escudo: typeof raw.url_escudo === "string" ? raw.url_escudo.trim() : "",
    cores,
    players,
  };
}

/** Lista de empréstimos por time: aceita o arquivo separado ou a chave dentro do próprio time. */
function loansFor(team, loansById) {
  if (Array.isArray(team?.["voltam-de-emprestimo"])) return team["voltam-de-emprestimo"];
  return loansById.get(slugify(team?.id || "")) || loansById.get(slugify(team?.nome || "")) || [];
}

export function normalizeData(raw, loansRaw = null) {
  const positions = (Array.isArray(raw?.posicoes) && raw.posicoes.length ? raw.posicoes : DEFAULT_POSITIONS).map((p) => ({
    id: p.id,
    label: p.label || p.id,
    sigla: p.sigla || "",
    singular: p.singular || SINGULAR[p.id] || p.label || p.id,
  }));
  const loansById = new Map();
  for (const t of Array.isArray(loansRaw?.times) ? loansRaw.times : []) {
    const list = Array.isArray(t?.["voltam-de-emprestimo"]) ? t["voltam-de-emprestimo"] : [];
    for (const key of [t?.id, t?.nome].filter(Boolean).map(slugify)) if (!loansById.has(key)) loansById.set(key, list);
  }
  const decisions = (Array.isArray(raw?.decisoes) && raw.decisoes.length === 4 ? raw.decisoes : DEFAULT_DECISIONS).map(
    (d, i) => ({
      id: d.id || DEFAULT_DECISIONS[i].id,
      label: d.label || DEFAULT_DECISIONS[i].label,
      cor: HEX.test(d.cor) ? d.cor : DEFAULT_DECISIONS[i].cor,
    })
  );
  const teams = (Array.isArray(raw?.times) ? raw.times : [])
    .map((t) => normalizeTeam(t, positions, loansFor(t, loansById)))
    .filter((t) => t && t.players.length)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  const texts = raw?.texts || {};
  return {
    slug: raw?.slug || "quem-fica-2027",
    version: Number(raw?.version) || 1,
    texts: {
      title: texts.title || "Quem fica para 2027?",
      coverTag: texts.coverTag || "",
      subtitle: texts.subtitle || "",
      ctaButton: texts.ctaButton || "Começar",
      chooseTeamTitle: texts.chooseTeamTitle || "Escolha o seu time",
      chooseTeamSubtitle: texts.chooseTeamSubtitle || "",
      squadSubtitle: texts.squadSubtitle || "",
      confirmButton: texts.confirmButton || "Ver meu elenco 2027",
      resultTitle: texts.resultTitle || "O {time} de 2027",
      resultSubtitle: texts.resultSubtitle || "",
      imageTitle: texts.imageTitle || "Quem fica para 2027?",
      imageFooter: texts.imageFooter || "",
      shareMessage: texts.shareMessage || "Reformulei o elenco do {time} para 2027! [link]",
    },
    assets: {
      coverImage: raw?.assets?.coverImage || "",
      uolLogo: raw?.assets?.uolLogo || "",
    },
    shareUrl: raw?.shareUrl || "",
    positions: positions.map(({ id, label, sigla }) => ({ id, label, sigla })),
    // Seções da tela do elenco: as posições e, por último, quem volta de empréstimo.
    groups: [...positions.map(({ id, label, sigla }) => ({ id, label, sigla })), { ...LOAN_GROUP }],
    decisions,
    teams,
  };
}

/** Texto com placeholders {time}, {fica}, {empresta}, {vende}, {dispensa}. */
export function fillTemplate(template, values) {
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (k in values ? String(values[k]) : m));
}

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const l = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
}

/** Cor de texto (branco ou grafite) com maior contraste sobre o fundo. */
export function textOn(bg) {
  const L = luminance(bg);
  return 1.05 / (L + 0.05) >= (L + 0.05) / (luminance("#202020") + 0.05) ? "#ffffff" : "#202020";
}

export function hexToRgba(hex, alpha) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
