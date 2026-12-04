// Imagem de compartilhamento desenhada com Canvas 2D nativo (sem bibliotecas).
// Imagens remotas (escudo e logo) só entram se o servidor liberar CORS; senão, são omitidas
// para não "contaminar" o canvas e impedir o download.

import { textOn } from "./data.js";

export const IMAGE_WIDTH = 1080;
export const IMAGE_HEIGHT = 1350;

const FONT = "UOLtext, Arial, sans-serif";
const PAD = 60;
const STRIPE_H = 14;
const HEADER_H = 300;
const FOOTER_H = 110;
const BAR_H = 18;

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);
}

async function ensureFonts() {
  if (!document.fonts || typeof document.fonts.load !== "function") return;
  try {
    await withTimeout(
      Promise.all([document.fonts.load(`700 40px ${FONT}`), document.fonts.load(`400 40px ${FONT}`)]),
      3000
    );
  } catch (e) {
    /* segue com fallback */
  }
}

function loadImage(src) {
  if (!src) return Promise.resolve(null);
  return withTimeout(
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    }),
    4000
  );
}

function hexToRgba(hex, a) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

function setSpacing(ctx, px) {
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${px}px`;
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

/** Distribui pílulas em linhas. */
function flow(ctx, names, f, maxWidth) {
  const padX = Math.round(f * 0.6);
  const gap = Math.round(f * 0.45);
  ctx.font = `700 ${f}px ${FONT}`;
  const rows = [];
  let row = [];
  let x = 0;
  for (const raw of names) {
    const label = fitText(ctx, raw, maxWidth - padX * 2);
    const w = Math.ceil(ctx.measureText(label).width) + padX * 2;
    if (row.length && x + w > maxWidth) {
      rows.push(row);
      row = [];
      x = 0;
    }
    row.push({ label, w, x });
    x += w + gap;
  }
  if (row.length) rows.push(row);
  return rows;
}

function metrics(f) {
  return {
    headH: Math.round(f * 1.9),
    afterHead: Math.round(f * 0.6),
    pillH: Math.round(f * 1.8),
    rowGap: Math.round(f * 0.45),
    sectionGap: Math.round(f * 1.15),
  };
}

function layout(ctx, sections, f, maxWidth) {
  const m = metrics(f);
  let total = 0;
  const laid = sections.map((s, i) => {
    const rows = s.names.length ? flow(ctx, s.names, f, maxWidth) : [];
    const bodyH = rows.length ? rows.length * m.pillH + (rows.length - 1) * m.rowGap : m.pillH;
    const h = m.headH + m.afterHead + bodyH;
    total += h + (i ? m.sectionGap : 0);
    return { ...s, rows, h };
  });
  return { laid, total, m };
}

function chooseLayout(ctx, sections, maxWidth, maxHeight) {
  for (let f = 34; f >= 18; f--) {
    const result = layout(ctx, sections, f, maxWidth);
    if (result.total <= maxHeight) return { ...result, f };
  }
  // Ainda não coube: resume a maior seção com "+N".
  const f = 18;
  const trimmed = sections.map((s) => ({ ...s, names: [...s.names], hidden: 0 }));
  for (let guard = 0; guard < 200; guard++) {
    const result = layout(ctx, trimmed.map((s) => ({ ...s, names: s.hidden ? [...s.names, `+${s.hidden}`] : s.names })), f, maxWidth);
    if (result.total <= maxHeight) return { ...result, f };
    const biggest = trimmed.reduce((a, b) => (b.names.length > a.names.length ? b : a));
    if (!biggest.names.length) return { ...result, f };
    biggest.names.pop();
    biggest.hidden++;
  }
  return { ...layout(ctx, sections, f, maxWidth), f };
}

function drawCrest(ctx, team, crestImg, x, y, size) {
  if (crestImg) {
    const r = Math.min(size / crestImg.naturalWidth, size / crestImg.naturalHeight);
    const w = crestImg.naturalWidth * r;
    const h = crestImg.naturalHeight * r;
    ctx.drawImage(crestImg, x + (size - w) / 2, y + (size - h) / 2, w, h);
    return;
  }
  const { primaria, secundaria } = team.cores;
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = secundaria;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2 - 8, 0, Math.PI * 2);
  ctx.fillStyle = primaria;
  ctx.fill();
  ctx.fillStyle = textOn(primaria);
  ctx.font = `700 ${Math.round(size * 0.3)}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  setSpacing(ctx, 0);
  ctx.fillText(team.sigla, x + size / 2, y + size / 2 + 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

function draw(ctx, { team, sections, texts, crestImg, logoImg }) {
  const W = IMAGE_WIDTH;
  const H = IMAGE_HEIGHT;
  const band = team.cores.primaria;
  const onBand = textOn(band);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  // Faixa das 4 decisões (assinatura do jogo)
  const segW = W / sections.length;
  sections.forEach((sec, i) => {
    ctx.fillStyle = sec.cor;
    ctx.fillRect(Math.round(i * segW), 0, Math.ceil(segW), STRIPE_H);
  });

  // Cabeçalho
  ctx.fillStyle = band;
  ctx.fillRect(0, STRIPE_H, W, HEADER_H - STRIPE_H);
  ctx.fillStyle = team.cores.secundaria;
  ctx.fillRect(0, HEADER_H - 6, W, 6);
  const crestSize = 170;
  drawCrest(ctx, team, crestImg, PAD, STRIPE_H + (HEADER_H - STRIPE_H - crestSize) / 2, crestSize);

  const tx = PAD + crestSize + 40;
  const tw = W - tx - PAD;
  ctx.fillStyle = onBand;
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 30px ${FONT}`;
  setSpacing(ctx, 3);
  ctx.fillText(fitText(ctx, texts.imageTitle.toUpperCase(), tw), tx, 128);
  setSpacing(ctx, 0);
  let nameSize = 84;
  ctx.font = `700 ${nameSize}px ${FONT}`;
  while (nameSize > 44 && ctx.measureText(team.nome.toUpperCase()).width > tw) {
    nameSize -= 2;
    ctx.font = `700 ${nameSize}px ${FONT}`;
  }
  ctx.fillText(fitText(ctx, team.nome.toUpperCase(), tw), tx, 128 + 16 + nameSize);

  // Barra de distribuição das decisões
  const total = sections.reduce((n, sec) => n + sec.count, 0);
  const barY = HEADER_H + 44;
  const barW = W - PAD * 2;
  ctx.save();
  roundRect(ctx, PAD, barY, barW, BAR_H, BAR_H / 2);
  ctx.fillStyle = "#e8e8e8";
  ctx.fill();
  ctx.clip();
  let bx = PAD;
  for (const sec of sections) {
    if (!total || !sec.count) continue;
    const w = (sec.count / total) * barW;
    ctx.fillStyle = sec.cor;
    ctx.fillRect(bx, barY, w + 1, BAR_H);
    bx += w;
  }
  ctx.restore();

  // Seções
  const top = barY + BAR_H + 40;
  const maxH = H - FOOTER_H - top - 36;
  const maxW = W - PAD * 2;
  const { laid, m, f } = chooseLayout(ctx, sections, maxW, maxH);

  let y = top;
  for (const s of laid) {
    // Rótulo da decisão
    const label = `${s.label.toUpperCase()}  ${s.count}`;
    ctx.font = `700 ${Math.round(f * 0.95)}px ${FONT}`;
    setSpacing(ctx, 2);
    const lw = Math.ceil(ctx.measureText(label).width) + f * 1.4;
    roundRect(ctx, PAD, y, lw, m.headH, 8);
    ctx.fillStyle = s.cor;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.fillText(label, PAD + f * 0.7, y + m.headH / 2 + 1);
    setSpacing(ctx, 0);
    y += m.headH + m.afterHead;

    if (!s.rows.length) {
      ctx.font = `400 ${f}px ${FONT}`;
      ctx.fillStyle = "#666666";
      ctx.fillText("Ninguém", PAD, y + m.pillH / 2);
      y += m.pillH;
    } else {
      ctx.font = `700 ${f}px ${FONT}`;
      s.rows.forEach((row, ri) => {
        for (const pill of row) {
          roundRect(ctx, PAD + pill.x, y, pill.w, m.pillH, m.pillH / 2);
          ctx.fillStyle = hexToRgba(s.cor, 0.1);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = s.cor;
          ctx.stroke();
          ctx.fillStyle = "#202020";
          ctx.fillText(pill.label, PAD + pill.x + Math.round(f * 0.6), y + m.pillH / 2 + 1);
        }
        y += m.pillH + (ri < s.rows.length - 1 ? m.rowGap : 0);
      });
    }
    y += m.sectionGap;
    ctx.textBaseline = "alphabetic";
  }

  // Rodapé
  ctx.fillStyle = "#09121f";
  ctx.fillRect(0, H - FOOTER_H, W, FOOTER_H);
  let logoW = 0;
  if (logoImg) {
    const lh = 56;
    const pad = 10;
    logoW = (logoImg.naturalWidth / logoImg.naturalHeight) * lh + pad * 2;
    const lx = W - PAD - logoW;
    const ly = H - FOOTER_H / 2 - lh / 2 - pad;
    roundRect(ctx, lx, ly, logoW, lh + pad * 2, 8);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.drawImage(logoImg, lx + pad, ly + pad, logoW - pad * 2, lh);
  }
  if (texts.imageFooter) {
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 30px ${FONT}`;
    ctx.textBaseline = "middle";
    ctx.fillText(fitText(ctx, texts.imageFooter, W - PAD * 2 - logoW - 24), PAD, H - FOOTER_H / 2 + 1);
    ctx.textBaseline = "alphabetic";
  }
}

function toBlob(canvas) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob vazio"))), "image/png");
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * @returns {Promise<Blob>}
 */
export async function renderShareImage({ team, decisions, picks, texts, logoUrl }) {
  await ensureFonts();
  const sections = decisions.map((d) => {
    const names = team.players.filter((p) => picks[p.id] === d.id).map((p) => p.nome);
    return { id: d.id, label: d.label, cor: d.cor, names, count: names.length };
  });

  const [crestImg, logoImg] = await Promise.all([loadImage(team.escudo), loadImage(logoUrl)]);

  const attempt = async (crest, logo) => {
    const canvas = document.createElement("canvas");
    canvas.width = IMAGE_WIDTH;
    canvas.height = IMAGE_HEIGHT;
    const ctx = canvas.getContext("2d");
    draw(ctx, { team, sections, texts, crestImg: crest, logoImg: logo });
    return toBlob(canvas);
  };

  try {
    return await attempt(crestImg, logoImg);
  } catch (e) {
    // Canvas contaminado por imagem sem CORS: refaz sem imagens remotas.
    return attempt(null, null);
  }
}

export function describeImage(team, decisions, picks) {
  return decisions
    .map((d) => {
      const names = team.players.filter((p) => picks[p.id] === d.id).map((p) => p.nome);
      return `${d.label}: ${names.length ? names.join(", ") : "ninguém"}.`;
    })
    .join(" ");
}
