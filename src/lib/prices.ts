import "server-only";
import { getJson } from "./remote";
import type { PriceReport, StoreOffer } from "./types";

const HOUR = 3600;
const GG = process.env.GGDEALS_API_BASE ?? "https://api.gg.deals";
const ITAD = process.env.ITAD_API_BASE ?? "https://api.isthereanydeal.com";
const SHARK = process.env.CHEAPSHARK_API_BASE ?? "https://www.cheapshark.com";

export type BestPrice = NonNullable<PriceReport["best"]>;

const money = (value: unknown) => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const safeUrl = (value: unknown, host: string) => {
  try {
    const url = new URL(String(value));
    return url.protocol === "https:" && (url.hostname === host || url.hostname.endsWith(`.${host}`)) ? url.href : null;
  } catch {
    return null;
  }
};

/**
 * GG.deals: menor preço oficial e menor histórico, em real. Plano grátis conta
 * 100 jogos por minuto e 1.000 por hora, por isso o cache de 6 horas.
 * Só lojas oficiais; revendedores de chave ficam de fora de propósito.
 */
export async function ggDeals(appids: number[]): Promise<Map<number, BestPrice>> {
  const key = process.env.GGDEALS_API_KEY?.trim();
  const out = new Map<number, BestPrice>();
  if (!key || !appids.length) return out;
  const ids = [...new Set(appids)].sort((a, b) => a - b).slice(0, 50);
  try {
    const data = await getJson<{
      data: Record<string, { url: string; prices: { currentRetail: string | null; historicalRetail: string | null; currency: string } } | null>;
    }>(`${GG}/v1/prices/by-steam-app-id/?ids=${ids.join(",")}&region=br&key=${encodeURIComponent(key)}`, 6 * HOUR);
    for (const [id, entry] of Object.entries(data.data ?? {})) {
      const url = entry && safeUrl(entry.url, "gg.deals");
      if (!entry || !url) continue;
      out.set(Number(id), {
        amount: money(entry.prices.currentRetail),
        low: money(entry.prices.historicalRetail),
        currency: entry.prices.currency,
        url,
      });
    }
  } catch (err) {
    console.error("GG.deals:", err instanceof Error ? err.message : "falhou");
  }
  return out;
}

interface ItadMoney { amount: number; currency: string }

/** IsThereAnyDeal: preço loja por loja. Liga sozinho quando existir ITAD_API_KEY. */
async function itad(appid: number): Promise<Pick<PriceReport, "offers" | "low">> {
  const key = process.env.ITAD_API_KEY?.trim();
  if (!key) return { offers: [], low: null };
  const post = (body: unknown): RequestInit => ({
    method: "POST",
    headers: { "Content-Type": "application/json", "ITAD-API-Key": key },
    body: JSON.stringify(body),
  });
  try {
    const found = await getJson<Record<string, string | null>>(`${ITAD}/lookup/id/shop/61/v1`, 168 * HOUR, post([`app/${appid}`]));
    const id = found[`app/${appid}`];
    if (!id) return { offers: [], low: null };
    const [game] = await getJson<
      { historyLow?: { all?: ItadMoney | null }; deals: { shop: { name: string }; price: ItadMoney; regular: ItadMoney; cut: number; url?: string }[] }[]
    >(`${ITAD}/games/prices/v3?country=BR`, HOUR, post([id]));
    return {
      offers: (game?.deals ?? [])
        .map((d) => ({
          shop: d.shop.name,
          amount: d.price.amount,
          regular: d.regular.amount,
          pct: d.cut,
          currency: d.price.currency,
          url: /^https:\/\//.test(d.url ?? "") ? d.url! : null,
        }))
        .sort((a, b) => a.amount - b.amount),
      low: game?.historyLow?.all ? { amount: game.historyLow.all.amount, currency: game.historyLow.all.currency } : null,
    };
  } catch (err) {
    console.error("IsThereAnyDeal:", err instanceof Error ? err.message : "falhou");
    return { offers: [], low: null };
  }
}

/** CheapShark: outras lojas, em dólar e com preço dos EUA. Não precisa de chave. */
async function cheapShark(appid: number): Promise<StoreOffer[]> {
  try {
    const [deals, stores] = await Promise.all([
      getJson<{ storeID: string; dealID: string; salePrice: string; normalPrice: string; savings: string }[]>(
        `${SHARK}/api/1.0/deals?steamAppID=${appid}&pageSize=20`,
        3 * HOUR,
      ),
      getJson<{ storeID: string; storeName: string }[]>(`${SHARK}/api/1.0/stores`, 168 * HOUR),
    ]);
    const names = new Map(stores.map((s) => [s.storeID, s.storeName]));
    return deals
      .filter((d) => names.has(d.storeID))
      .map((d) => ({
        shop: names.get(d.storeID)!,
        amount: Number(d.salePrice),
        regular: Number(d.normalPrice),
        pct: Math.round(Number(d.savings)),
        currency: "USD",
        url: `https://www.cheapshark.com/redirect?dealID=${d.dealID}`,
      }))
      .sort((a, b) => a.amount - b.amount)
      .slice(0, 8);
  } catch (err) {
    console.error("CheapShark:", err instanceof Error ? err.message : "falhou");
    return [];
  }
}

export async function priceReport(appid: number): Promise<PriceReport> {
  const [gg, deals, usd] = await Promise.all([ggDeals([appid]), itad(appid), cheapShark(appid)]);
  return { offers: deals.offers, low: deals.low, best: gg.get(appid) ?? null, usd };
}
