// Integração com o iframe UOL. Sem bridge (preview), tudo segue funcionando.

let scheduled = false;

export function syncHeight() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    try {
      if (typeof window.syncHeight === "function") window.syncHeight(null, true);
    } catch (e) {
      /* ignore */
    }
  });
}

/** Um único observer na raiz; devolve a função de limpeza. */
export function watchHeight(el) {
  syncHeight();
  if (typeof ResizeObserver !== "function" || !el) return () => {};
  const ro = new ResizeObserver(() => syncHeight());
  ro.observe(el);
  return () => ro.disconnect();
}
