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

/** Abre o popup a partir do clique. Retorna false se o navegador bloqueou. */
export function openShare(network, text, baseLink) {
  const n = NETWORKS[network];
  if (!n) return false;
  const link = withUtm(baseLink, network);
  if (n.needsLink && !link) return false;
  const win = window.open("", "_blank", "width=600,height=560");
  if (!win) return false;
  try {
    win.opener = null;
  } catch (e) {
    /* ignore */
  }
  win.location.href = n.build(text, link);
  return true;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
