// Métricas UOL, com guarda: nunca interrompem o fluxo do jogo.

function resolveBridge() {
  try {
    if (window.parent && window.parent !== window && window.parent.$GameEvents) {
      return window.parent.$GameEvents;
    }
  } catch (e) {
    /* cross-origin */
  }
  try {
    return window.$GameEvents || null;
  } catch (e) {
    return null;
  }
}

/** Clique inicial em "Começar". Não dispara no mount. */
export function trackStart(slug, version) {
  try {
    const bridge = resolveBridge();
    if (bridge && typeof bridge.onStart === "function") bridge.onStart(slug, version);
  } catch (e) {
    /* ignore */
  }
}
