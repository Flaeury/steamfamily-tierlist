import "server-only";
import { EXCLUDED_TAGS, isAdult, isRealGame } from "./filter";
import { getJson } from "./remote";
import type { Game, Price } from "./types";

const API = process.env.STEAM_API_BASE ?? "https://api.steampowered.com";
const STORE = process.env.STEAM_STORE_BASE ?? "https://store.steampowered.com";
const ASSETS = "https://shared.akamai.steamstatic.com/store_item_assets/";

const FAMILY_SHARING = 62; // categoria "Compartilhamento em família"
const MINUTE = 60;
const HOUR = 60 * MINUTE;
const CONTEXT = { language: "brazilian", country_code: "BR" };
const BASE_REQUEST = {
  include_assets: true,
  include_reviews: true,
  include_release: true,
  include_basic_info: true,
  include_tag_count: 20,
  include_all_purchase_options: true,
};

interface PurchaseOption {
  packageid?: number;
  bundleid?: number;
  included_game_count?: number;
  final_price_in_cents?: string;
  original_price_in_cents?: string;
  discount_pct?: number;
  active_discounts?: { discount_end_date?: number }[];
}

interface StoreItem {
  success: number;
  visible?: boolean;
  unlisted?: boolean;
  appid: number;
  name: string;
  type?: number;
  is_free?: boolean;
  is_coming_soon?: boolean;
  categories?: { feature_categoryids?: number[] };
  content_descriptorids?: number[];
  tags?: { tagid: number; weight: number }[];
  assets?: Record<string, string | number | undefined>;
  release?: { steam_release_date?: number; original_steam_release_date?: number; is_coming_soon?: boolean };
  reviews?: { summary_filtered?: { review_count: number; percent_positive: number; review_score_label: string } };
  basic_info?: { short_description?: string; developers?: { name: string }[]; publishers?: { name: string }[] };
  best_purchase_option?: PurchaseOption;
  purchase_options?: PurchaseOption[];
  screenshots?: { all_ages_screenshots?: { filename: string; ordinal: number }[] };
}

function endpoint(path: string, input: object) {
  return `${API}/${path}?input_json=${encodeURIComponent(JSON.stringify(input))}`;
}

/**
 * Endereço da imagem. Os jogos novos guardam a capa em uma pasta com código
 * (".../5793160/a581c17.../header.jpg"); montar ".../5793160/header.jpg" na mão
 * dava 404, e era por isso que alguns apareciam sem foto.
 */
function asset(item: StoreItem, ...names: string[]): string | null {
  const format = item.assets?.asset_url_format;
  if (typeof format !== "string") return null;
  for (const name of names) {
    const file = item.assets?.[name];
    if (typeof file === "string" && file) return ASSETS + format.replace("${FILENAME}", file);
  }
  return null;
}

/** Preço do jogo sozinho. A "melhor opção" da Steam às vezes é um pacote com outros jogos. */
function priceOf(item: StoreItem): Price | null {
  const option =
    item.purchase_options?.find((o) => o.packageid && !o.bundleid && o.included_game_count === 1) ??
    (item.best_purchase_option?.packageid ? item.best_purchase_option : undefined);
  const final = Number(option?.final_price_in_cents);
  if (!option || !Number.isFinite(final) || final <= 0) return null;
  const ends = (option.active_discounts ?? []).map((d) => d.discount_end_date ?? 0).filter(Boolean);
  return {
    final,
    original: Number(option.original_price_in_cents ?? final),
    pct: option.discount_pct ?? 0,
    endsAt: ends.length ? Math.min(...ends) : null,
  };
}

function toGame(item: StoreItem): Game {
  const summary = item.reviews?.summary_filtered;
  const release = item.release;
  return {
    appid: item.appid,
    name: item.name.trim(),
    header: asset(item, "header", "main_capsule", "small_capsule"),
    library: asset(item, "library_capsule", "hero_capsule"),
    hero: asset(item, "library_hero", "main_capsule", "header"),
    price: priceOf(item),
    isFree: !!item.is_free,
    comingSoon: !!(item.is_coming_soon || release?.is_coming_soon),
    releaseAt: release?.original_steam_release_date ?? release?.steam_release_date ?? null,
    review: summary?.review_count
      ? { pct: summary.percent_positive, count: summary.review_count, label: summary.review_score_label }
      : null,
    tags: [...(item.tags ?? [])].sort((a, b) => b.weight - a.weight).map((t) => t.tagid),
    description: item.basic_info?.short_description ?? "",
    developers: item.basic_info?.developers?.map((d) => d.name) ?? [],
    publishers: item.basic_info?.publishers?.map((p) => p.name) ?? [],
    shareable: item.categories?.feature_categoryids?.includes(FAMILY_SHARING) ?? false,
    screenshots: (item.screenshots?.all_ages_screenshots ?? [])
      .sort((a, b) => a.ordinal - b.ordinal)
      .slice(0, 8)
      .map((s) => ASSETS + s.filename),
  };
}

export type Verdict = "ok" | "adulto" | "extra" | "inexistente";

export interface Checked {
  game: Game;
  verdict: Verdict;
}

function check(item: StoreItem): Checked {
  const verdict: Verdict = !isRealGame(item) ? "extra" : isAdult(item) ? "adulto" : "ok";
  return { game: toGame(item), verdict };
}

type ItemsResponse = { response: { store_items?: StoreItem[] } };

/** Roda até 6 pedidos por vez, para uma biblioteca grande não virar uma rajada na Steam. */
async function settle<T>(jobs: (() => Promise<T>)[]): Promise<PromiseSettledResult<T>[]> {
  const out: PromiseSettledResult<T>[] = [];
  for (let i = 0; i < jobs.length; i += 6) out.push(...(await Promise.allSettled(jobs.slice(i, i + 6).map((job) => job()))));
  return out;
}

/** Detalhes de vários jogos, na ordem pedida, com o resultado do filtro de cada um. */
export async function getChecked(appids: number[], options: { revalidate?: number; screenshots?: boolean; light?: boolean } = {}) {
  const ids = [...new Set(appids)];
  // Lotes em ordem fixa: o mesmo conjunto de jogos reaproveita o mesmo cache.
  const sorted = [...ids].sort((a, b) => a - b);
  const size = options.light ? 80 : 40;
  const batches: number[][] = [];
  for (let i = 0; i < sorted.length; i += size) batches.push(sorted.slice(i, i + size));
  const request = options.light ? { include_assets: true, include_tag_count: 20 } : options.screenshots ? { ...BASE_REQUEST, include_screenshots: true } : BASE_REQUEST;
  const results = await settle(
    batches.map((batch) => () =>
      getJson<ItemsResponse>(
        endpoint("IStoreBrowseService/GetItems/v1/", {
          ids: batch.map((appid) => ({ appid })),
          context: CONTEXT,
          data_request: request,
        }),
        options.revalidate ?? 30 * MINUTE,
      ),
    ),
  );
  if (results.length && results.every((r) => r.status === "rejected")) throw (results[0] as PromiseRejectedResult).reason;
  const map = new Map<number, Checked>();
  for (const result of results) {
    if (result.status === "rejected") {
      console.error(result.reason);
      continue;
    }
    for (const item of result.value.response.store_items ?? []) {
      if (item.success === 1 && item.appid) map.set(item.appid, check(item));
    }
  }
  return new Map(ids.filter((id) => map.has(id)).map((id) => [id, map.get(id)!]));
}

export async function getGame(appid: number): Promise<Checked | null> {
  return (await getChecked([appid], { screenshots: true })).get(appid) ?? null;
}

export interface QueryOptions {
  start?: number;
  count?: number;
  sort?: number;
  tag?: number;
  minDiscount?: number;
  comingSoon?: boolean;
}

/** Vitrine da Steam: já pede só jogos e já exclui as tags adultas na origem. */
export async function queryStore(o: QueryOptions) {
  const count = o.count ?? 36;
  const start = o.start ?? 0;
  const data = await getJson<{ response: { metadata: { total_matching_records: number }; store_items?: StoreItem[] } }>(
    endpoint("IStoreQueryService/Query/v1/", {
      query: {
        start,
        count,
        sort: o.sort ?? 10,
        filters: {
          ...(o.comingSoon ? { coming_soon_only: true } : { released_only: true }),
          type_filters: { include_games: true },
          tagids_exclude: EXCLUDED_TAGS.map(String),
          ...(o.tag ? { tagids_must_match: [{ tagids: [String(o.tag)] }] } : {}),
          ...(o.minDiscount ? { price_filters: { min_discount_percent: o.minDiscount, exclude_free_items: true } } : o.comingSoon ? {} : { price_filters: { exclude_free_items: true } }),
        },
      },
      context: CONTEXT,
      data_request: BASE_REQUEST,
    }),
    20 * MINUTE,
  );
  const total = data.response.metadata.total_matching_records;
  return {
    items: (data.response.store_items ?? []).filter((i) => i.success === 1 && i.visible !== false).map(check),
    next: start + count < Math.min(total, 1000) ? start + count : null,
  };
}

const ids = (data: { response: { ids?: { appid?: number }[] } }) =>
  (data.response.ids ?? []).flatMap((i) => (i.appid ? [i.appid] : []));

export async function searchIds(term: string) {
  return ids(
    await getJson(
      endpoint("IStoreQueryService/SearchSuggestions/v1/", {
        query_name: "api",
        search_term: term,
        max_results: 40,
        filters: { type_filters: { include_games: true } },
        context: CONTEXT,
      }),
      6 * HOUR,
    ),
  );
}

export async function similarIds(appid: number, count = 24) {
  return ids(
    await getJson(
      endpoint("IStoreQueryService/MoreLikeThis/v1/", {
        query_name: "api",
        item_id: { appid },
        count,
        context: CONTEXT,
        filters: { type_filters: { include_games: true } },
      }),
      24 * HOUR,
    ),
  );
}

export async function newReleaseIds() {
  const data = await getJson<{ new_releases?: { items?: { id: number }[] } }>(
    `${STORE}/api/featuredcategories?cc=br&l=portuguese`,
    20 * MINUTE,
  );
  return (data.new_releases?.items ?? []).map((i) => i.id);
}

export async function tagNames(): Promise<Map<number, string>> {
  try {
    const data = await getJson<{ response: { tags: { tagid: number; name: string }[] } }>(
      `${API}/IStoreService/GetTagList/v1/?language=brazilian`,
      7 * 24 * HOUR,
    );
    return new Map(data.response.tags.map((t) => [t.tagid, t.name.trim()]));
  } catch (err) {
    console.error(err);
    return new Map(); // sem os nomes a página continua funcionando
  }
}
