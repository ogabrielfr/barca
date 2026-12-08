// Fotos dos jogadores.
// O servidor de imagens responde "não encontrada" (404) a parte dos pedidos da miniatura
// (_v2_80x80), mesmo para fotos que existem, e piora quando recebe muitos de uma vez. Por
// isso as fotos entram numa fila com poucos pedidos ao mesmo tempo, e a que falha é pedida
// de novo antes de o cartão mostrar as iniciais. Na terceira tentativa vale a versão
// _v2_1x1 da mesma foto, que o servidor entrega de forma estável, mas é o arquivo original
// (de 4 KB a 600 KB), por isso só entra quando a miniatura falhou duas vezes.

const MAX_PARALLEL = 4;
const RETRY_DELAYS = [800, 1500, 4000]; // espera antes de cada nova tentativa (ms)
const TIMEOUT = 12000;
const THUMB = /_v2_\d+x\d+(\.[a-z]+)$/i;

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

// Tentativas: miniatura, miniatura de novo, versão _v2_1x1 (se houver) e miniatura outra vez.
// A repetição leva "?r=N" para não reaproveitar a resposta de erro guardada em cache.
function attemptUrl(url, n) {
  const again = (u, k) => `${u}${u.includes("?") ? "&" : "?"}r=${k}`;
  if (n === 0) return url;
  if (n === 2 && THUMB.test(url)) return url.replace(THUMB, "_v2_1x1$1");
  return again(url, n);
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
