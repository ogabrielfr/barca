// Normaliza o JSON editorial (src/data/elenco-2027.json ou window.GAME_DATA).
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

function normalizeTeam(raw, positions) {
  const nome = String(raw?.nome || "").trim();
  if (!nome) return null;
  const id = raw.id ? slugify(raw.id) : slugify(nome);
  const cores = {
    primaria: HEX.test(raw?.cores?.primaria) ? raw.cores.primaria : "#202020",
    secundaria: HEX.test(raw?.cores?.secundaria) ? raw.cores.secundaria : "#ffffff",
  };
  const usedIds = new Set();
  const players = [];
  for (const pos of positions) {
    const list = Array.isArray(raw?.elenco?.[pos.id]) ? raw.elenco[pos.id] : [];
    for (const p of list) {
      const pname = String(p?.nome || "").trim();
      if (!pname) continue;
      let pid = p.id ? slugify(p.id) : slugify(pname);
      let n = 2;
      while (usedIds.has(pid)) pid = `${slugify(pname)}-${n++}`;
      usedIds.add(pid);
      const idade = Number.isFinite(Number(p.idade)) && Number(p.idade) > 0 ? Math.round(Number(p.idade)) : null;
      players.push({
        id: pid,
        nome: pname,
        idade,
        posicao: pos.id,
        foto: typeof p.url_imagem === "string" ? p.url_imagem.trim() : "",
        obs: typeof p.obs === "string" ? p.obs.trim() : "",
      });
    }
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

export function normalizeData(raw) {
  const positions = Array.isArray(raw?.posicoes) && raw.posicoes.length ? raw.posicoes : DEFAULT_POSITIONS;
  const decisions = (Array.isArray(raw?.decisoes) && raw.decisoes.length === 4 ? raw.decisoes : DEFAULT_DECISIONS).map(
    (d, i) => ({
      id: d.id || DEFAULT_DECISIONS[i].id,
      label: d.label || DEFAULT_DECISIONS[i].label,
      cor: HEX.test(d.cor) ? d.cor : DEFAULT_DECISIONS[i].cor,
    })
  );
  const teams = (Array.isArray(raw?.times) ? raw.times : [])
    .map((t) => normalizeTeam(t, positions))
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
    positions: positions.map((p) => ({ id: p.id, label: p.label || p.id, sigla: p.sigla || "" })),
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
