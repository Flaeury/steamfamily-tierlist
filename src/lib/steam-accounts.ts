import "server-only";
import { db, must } from "./db";
import { ApiError } from "./http";

const API = process.env.STEAM_API_BASE ?? "https://api.steampowered.com";
const EVERY = 12 * 60 * 60 * 1000;

export const isStale = (checkedAt: string | null) => !checkedAt || Date.now() - Date.parse(checkedAt) > EVERY;

/** Rotas que exigem a chave da Steam. Sem cache: queremos sempre o estado atual. */
async function steam<T>(path: string, params: Record<string, string>): Promise<T> {
  const key = process.env.STEAM_API_KEY?.trim();
  if (!key) throw new Error("Falta STEAM_API_KEY");
  const url = `${API}/${path}?${new URLSearchParams({ key, ...params })}`;
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Steam respondeu ${res.status} em ${path}`); // sem a URL, que leva a chave
  return res.json() as Promise<T>;
}

/** Aceita o link do perfil (com número ou nome personalizado), só o número ou só o nome personalizado. */
export async function resolveSteamId(input: unknown): Promise<string> {
  const text = typeof input === "string" ? input.trim().slice(0, 200) : "";
  const direct = text.match(/^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/profiles\/(7656\d{13})(?:[/?#]|$)/i)?.[1] ?? text.match(/^7656\d{13}$/)?.[0];
  if (direct) return direct;
  const vanity = text.match(/^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/id\/([\w-]{2,64})(?:[/?#]|$)/i)?.[1] ?? text.match(/^[\w-]{2,64}$/)?.[0];
  if (!vanity) throw new ApiError(400, "Não entendi esse link. Copie o endereço do seu perfil na Steam, ele começa com steamcommunity.com");
  const { response } = await steam<{ response: { success: number; steamid?: string } }>("ISteamUser/ResolveVanityURL/v1/", { vanityurl: vanity });
  if (response.success !== 1 || !response.steamid) throw new ApiError(404, "Não achei esse perfil. O nome que aparece na Steam não serve: abra seu perfil no navegador e copie o endereço inteiro.");
  return response.steamid;
}

interface Wished { appid: number; priority?: number; date_added?: number }

/** Lista de desejos na ordem da pessoa. Nulo quando a Steam não respondeu; vazia também pode ser lista privada. */
async function readWishlist(steamid: string): Promise<number[] | null> {
  try {
    const { response } = await steam<{ response: { items?: Wished[] } }>("IWishlistService/GetWishlist/v1/", { steamid });
    // Prioridade 0 é "sem ordem definida": vai para o fim, do mais novo para o mais antigo.
    const order = (w: Wished) => w.priority || Infinity;
    return [...(response.items ?? [])]
      .sort((a, b) => (order(a) === order(b) ? (b.date_added ?? 0) - (a.date_added ?? 0) : order(a) - order(b)))
      .map((w) => w.appid);
  } catch (err) {
    console.error("Lista de desejos da Steam:", err instanceof Error ? err.message : "falhou");
    return null;
  }
}

interface Owned { appid: number; name?: string; playtime_forever?: number }

/** Lê os jogos de uma conta e salva. Se der errado, a última lista boa continua valendo. */
export async function syncAccount(account: { id: string; steam_id: string }): Promise<"ok" | "privada" | "erro"> {
  const now = new Date().toISOString();
  try {
    const [owned, profile, wishlist] = await Promise.all([
      // Sem skip_unvetted_apps a Steam esconde os jogos com "recursos de perfil limitados".
      steam<{ response: { game_count?: number; games?: Owned[] } }>("IPlayerService/GetOwnedGames/v1/", { steamid: account.steam_id, include_appinfo: "true", skip_unvetted_apps: "false" }),
      steam<{ response: { players?: { personaname?: string }[] } }>("ISteamUser/GetPlayerSummaries/v2/", { steamids: account.steam_id }).catch(() => null),
      readWishlist(account.steam_id),
    ]);
    const name = profile?.response.players?.[0]?.personaname;
    const wished = wishlist ? { wishlist } : {}; // sem resposta, a última lista boa continua valendo
    const games = owned.response.games;
    // Com "Detalhes dos jogos" fechado, a Steam responde vazio em vez de dar erro.
    if (!games) {
      must(await db().from("steam_accounts").update({ status: "privada", checked_at: now, ...(name ? { name } : {}), ...wished }).eq("id", account.id));
      return "privada";
    }
    must(
      await db().from("steam_accounts").update({
        ...(name ? { name } : {}),
        ...wished,
        appids: games.map((g) => g.appid),
        games: games.map((g) => ({ appid: g.appid, name: g.name ?? "" })),
        top_played: [...games].filter((g) => (g.playtime_forever ?? 0) >= 120).sort((a, b) => b.playtime_forever! - a.playtime_forever!).slice(0, 10).map((g) => g.appid),
        status: "ok",
        synced_at: now,
        checked_at: now,
      }).eq("id", account.id),
    );
    return "ok";
  } catch (err) {
    console.error("Biblioteca da Steam:", err instanceof Error ? err.message : "falhou");
    await db().from("steam_accounts").update({ status: "erro", checked_at: now }).eq("id", account.id);
    return "erro";
  }
}

/** Atualiza as contas não conferidas nas últimas 12 horas. */
export async function syncStale() {
  const limit = new Date(Date.now() - EVERY).toISOString();
  // Marcar antes de ler evita que duas visitas ao mesmo tempo repitam o trabalho.
  const { data, error } = await db().from("steam_accounts").update({ checked_at: new Date().toISOString() })
    .or(`checked_at.is.null,checked_at.lt.${limit}`).select("id, steam_id");
  if (error) return console.error(error);
  for (const account of data ?? []) await syncAccount(account);
}

/** Liga uma conta da Steam a alguém do site ou, com userId nulo, só à família. */
export async function linkAccount(input: unknown, userId: string | null) {
  const steam_id = await resolveSteamId(input);
  const existing = must(await db().from("steam_accounts").select("id, user_id").eq("steam_id", steam_id).maybeSingle());
  if (existing && existing.user_id !== userId && (existing.user_id || !userId)) throw new ApiError(409, "Essa conta da Steam já está ligada ao site");
  if (userId) must(await db().from("steam_accounts").delete().eq("user_id", userId).neq("steam_id", steam_id));
  const row = existing
    ? must(await db().from("steam_accounts").update({ user_id: userId }).eq("id", existing.id).select("id, steam_id").single())
    : must(await db().from("steam_accounts").insert({ steam_id, user_id: userId }).select("id, steam_id").single());
  const status = await syncAccount(row!);
  const saved = must(await db().from("steam_accounts").select("name, appids").eq("id", row!.id).single());
  return { status, name: saved!.name as string, count: (saved!.appids as number[]).length };
}
