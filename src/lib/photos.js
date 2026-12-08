// Fotos dos jogadores.
// O servidor de imagens responde "não encontrada" (404) a parte dos pedidos quando recebe
// muitos de uma vez, mesmo para fotos que existem. Por isso as fotos entram numa fila com
// poucos pedidos ao mesmo tempo, e a que falha é pedida de novo, com intervalo crescente,
// antes de o cartão mostrar as iniciais.

const MAX_PARALLEL = 4;
const RETRY_DELAYS = [800, 2000, 4500]; // espera antes de cada nova tentativa (ms)
const TIMEOUT = 12000;

const results = new Map(); // url -> Promise<string | null>
const queue = [];
let active = 0;

function tryLoad(src) {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => done(false), TIMEOUT);
    function done(ok) {
      clearTimeout(timer);
      img.onload = img.onerror = null;
      resolve(ok);
    }
    img.decoding = "async";
    img.onload = () => done(img.naturalWidth > 0);
    img.onerror = () => done(false);
    img.src = src;
  });
}

// Uma nova tentativa leva "?r=N" para não reaproveitar a resposta de erro guardada em cache.
function attemptUrl(url, n) {
  return n ? `${url}${url.includes("?") ? "&" : "?"}r=${n}` : url;
}

function run(job) {
  const src = attemptUrl(job.url, job.n);
  return tryLoad(src).then((ok) => {
    if (ok) return job.resolve(src);
    if (job.n >= RETRY_DELAYS.length) return job.resolve(null);
    // Libera a vaga durante a espera; a nova tentativa volta para a fila.
    setTimeout(() => {
      queue.push({ ...job, n: job.n + 1 });
      pump();
    }, RETRY_DELAYS[job.n]);
  });
}

function pump() {
  while (active < MAX_PARALLEL && queue.length) {
    active++;
    run(queue.shift()).finally(() => {
      active--;
      pump();
    });
  }
}

/**
 * Carrega a foto pela fila. Resolve com o endereço que abriu ou com null se todas as
 * tentativas falharem (aí o cartão mostra as iniciais; uma visita depois tenta de novo).
 * @param {string} url
 * @returns {Promise<string | null>}
 */
export function loadPhoto(url) {
  if (!url) return Promise.resolve(null);
  if (!results.has(url)) {
    const promise = new Promise((resolve) => {
      queue.push({ url, n: 0, resolve });
      pump();
    }).then((src) => {
      if (!src) results.delete(url);
      return src;
    });
    results.set(url, promise);
  }
  return results.get(url);
}
