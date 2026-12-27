import "server-only";

/** Busca JSON com tempo limite e uma nova tentativa, guardando a resposta em cache. */
export async function getJson<T>(url: string, revalidate: number, init: RequestInit = {}): Promise<T> {
  let last: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: { "User-Agent": "steamfamily-tierlist/2.0", ...init.headers },
        signal: AbortSignal.timeout(7000),
        next: { revalidate },
      });
      if (res.ok) return (await res.json()) as T;
      const reason = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 200);
      // Tira a chave do texto, caso o serviço a repita na resposta.
      const key = new URL(url).searchParams.get("key");
      last = new Error(`${new URL(url).host} respondeu ${res.status}: ${key ? reason.replaceAll(key, "[chave]") : reason}`);
      if (res.status < 500) break; // 4xx, inclusive limite estourado: insistir só piora
    } catch (err) {
      last = err;
    }
  }
  throw last;
}
