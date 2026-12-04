// Persistência das escolhas do usuário (somente no aparelho dele).
// Chave com prefixo UOLGames-, versionada; tolera localStorage ausente ou corrompido.

const PREFIX = "UOLGames-";

function resetRequested() {
  try {
    if (window.isReset) return true;
  } catch (e) {
    /* ignore */
  }
  try {
    return new URLSearchParams(window.location.search).has("reset");
  } catch (e) {
    return false;
  }
}

function safeStorage() {
  try {
    const s = window.localStorage;
    const probe = `${PREFIX}probe`;
    s.setItem(probe, "1");
    s.removeItem(probe);
    return s;
  } catch (e) {
    return null;
  }
}

/**
 * @param {string} slug    identificador do produto
 * @param {number} version versão dos dados; mudar a versão descarta o estado salvo
 * @param {(teamId: string, playerId: string, decision: string) => boolean} isValid
 */
export function createStore(slug, version, isValid) {
  const key = `${PREFIX}${slug}`;
  const storage = safeStorage();
  const resetMode = resetRequested();

  if (resetMode && storage) {
    try {
      storage.removeItem(key);
    } catch (e) {
      /* ignore */
    }
  }

  function load() {
    if (!storage || resetMode) return {};
    try {
      const parsed = JSON.parse(storage.getItem(key) || "null");
      if (!parsed || parsed.v !== version || typeof parsed.times !== "object") return {};
      const clean = {};
      for (const [teamId, picks] of Object.entries(parsed.times)) {
        if (!picks || typeof picks !== "object") continue;
        for (const [playerId, decision] of Object.entries(picks)) {
          if (isValid(teamId, playerId, decision)) {
            (clean[teamId] ||= {})[playerId] = decision;
          }
        }
      }
      return clean;
    } catch (e) {
      return {};
    }
  }

  function save(times) {
    // Enquanto o modo reset estiver ativo, não regrava.
    if (!storage || resetMode) return;
    try {
      storage.setItem(key, JSON.stringify({ v: version, times }));
    } catch (e) {
      /* cota cheia ou bloqueio: segue em memória */
    }
  }

  return { load, save };
}
