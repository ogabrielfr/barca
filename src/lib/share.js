// Compartilhamento social por popup (padrão dos jogos UOL) e download da imagem.

const NETWORKS = {
  whatsapp: {
    label: "WhatsApp",
    build: (text, link) =>
      `https://api.whatsapp.com/send?${new URLSearchParams({ text: link ? text.replace("[link]", link) : text.replace("[link]", "").trim() })}`,
  },
  facebook: {
    label: "Facebook",
    build: (_text, link) => `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: link })}`,
    needsLink: true,
  },
  twitter: {
    label: "X",
    build: (text, link) => {
      const params = new URLSearchParams({ text: text.replace("[link]", "").trim() });
      if (link) params.set("url", link);
      return `https://twitter.com/intent/tweet?${params}`;
    },
  },
};

export const SHARE_NETWORKS = Object.entries(NETWORKS).map(([id, n]) => ({ id, label: n.label, needsLink: !!n.needsLink }));

/** URL pública do produto: a configurada no JSON ou a página atual, se não for iframe/localhost. */
export function publicUrl(configured) {
  if (configured) return configured;
  try {
    const inFrame = window.top !== window.self;
    const { protocol, hostname } = window.location;
    if (!inFrame && /^https?:$/.test(protocol) && !/^(localhost|127\.|0\.0\.0\.0)/.test(hostname)) {
      return window.location.href.split("#")[0].split("?")[0];
    }
  } catch (e) {
    /* ignore */
  }
  return "";
}

export function withUtm(link, network) {
  if (!link) return "";
  try {
    const url = new URL(link);
    url.searchParams.set("utm_source", `${network}-network`);
    url.searchParams.set("utm_medium", "compartilhar_conteudo");
    url.searchParams.set("utm_campaign", "organica");
    url.searchParams.set("utm_content", "geral");
    return url.toString();
  } catch (e) {
    return "";
  }
}

/** URL final da rede, com UTM. Vazia se a rede exige link e não há URL pública. */
export function shareHref(network, text, baseLink) {
  const n = NETWORKS[network];
  if (!n) return "";
  const link = withUtm(baseLink, network);
  if (n.needsLink && !link) return "";
  return n.build(text, link);
}

/**
 * Abre o popup a partir do clique. Retorna false se o navegador bloqueou;
 * nesse caso o botão (um link com target _blank) segue o caminho normal.
 */
export function openSharePopup(href) {
  if (!href) return false;
  let win = null;
  try {
    win = window.open("", "_blank", "width=600,height=560");
  } catch (e) {
    win = null;
  }
  if (!win) return false;
  try {
    win.opener = null;
    win.location.href = href;
  } catch (e) {
    return false;
  }
  return true;
}

// Prévia como artifact do Claude: o quadro bloqueia <a download>; usa o recurso "downloads".
const artifactDownloads =
  import.meta.env.MODE === "artifact" && typeof window.claude?.use === "function"
    ? window.claude.use("downloads").catch(() => null)
    : null;

/**
 * Salva a imagem. Resolve "saved", "declined" ou "unavailable".
 */
export async function saveBlob(blob, filename) {
  if (import.meta.env.MODE === "artifact") {
    const ns = artifactDownloads ? await artifactDownloads : null;
    if (!ns) return "unavailable";
    try {
      await ns.save({ filename, data: blob });
      return "saved";
    } catch (e) {
      return e && e.code === "declined" ? "declined" : "unavailable";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "saved";
}
