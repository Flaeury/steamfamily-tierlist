import "server-only";
import { cache } from "react";
import { db, must } from "./db";
import { after } from "next/server";
import { isStale, syncStale } from "./steam-accounts";
import { getChecked, queryStore, similarIds, type Checked } from "./steam";
import type { CardData, Game, Person, Weight } from "./types";

export interface Vote { appid: number; user_id: string; weight: Weight }
export interface GameRow { appid: number; name: string; purchased: boolean; purchased_at: string | null }

interface Page<T> { data: T[] | null; error: { message: string; code?: string } | null }

/** O Supabase devolve no máximo 1.000 linhas por vez; isto busca todas. */
async function all<T>(page: (from: number, to: number) => PromiseLike<Page<T>>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const batch = must(await page(from, from + 999)) ?? [];
    rows.push(...batch);
    if (batch.length < 1000) return rows;
  }
}

/** Alguém da família: com cadastro no site, com conta Steam, ou os dois. */
export interface FamilyPerson extends Person { member: boolean; steam: SteamAccount | null }

/** Tudo que a família marcou. Lido uma vez por página. */
export interface SteamAccount { id: string; user_id: string | null; name: string; appids: number[]; top_played: number[]; wishlist: number[]; checked_at: string | null }

export const family = cache(async () => {
  const [votes, games, blocked, allowed, users, accounts] = await Promise.all([
    all<Vote>((a, b) => db().from("likes").select("appid, user_id, weight").order("appid").order("user_id").range(a, b)),
    all<GameRow>((a, b) => db().from("games").select("appid, name, purchased, purchased_at").order("appid").range(a, b)),
    all<{ appid: number }>((a, b) => db().from("blocked_games").select("appid").order("appid").range(a, b)),
    all<{ appid: number }>((a, b) => db().from("allowed_games").select("appid").order("appid").range(a, b)),
    all<Person & { approved: boolean }>((a, b) => db().from("users").select("id, username, avatar_url, approved").order("id").range(a, b)),
    all<SteamAccount>((a, b) => db().from("steam_accounts").select("id, user_id, name, appids, top_played, wishlist, checked_at").order("id").range(a, b)),
  ]);
  const members = new Map(users.filter((u) => u.approved).map((u) => [u.id, { id: u.id, username: u.username, avatar_url: u.avatar_url }]));
  // Biblioteca da Steam de cada um. Quem perdeu o acesso ao site deixa de contar.
  const libraries = accounts.filter((a) => !a.user_id || members.has(a.user_id));
  const steamOwners = new Map<number, string[]>();
  const wishers = new Map<number, string[]>();
  // Quem usa o site, mais as contas Steam que a admin adicionou de quem não usa.
  const people: FamilyPerson[] = [...members.values()].map((m) => ({ ...m, member: true, steam: libraries.find((l) => l.user_id === m.id) ?? null }));
  for (const lib of libraries) {
    const label = (lib.user_id && members.get(lib.user_id)?.username) || lib.name || "alguém da família";
    if (!lib.user_id) people.push({ id: lib.id, username: label, avatar_url: null, member: false, steam: lib });
    for (const id of lib.appids) steamOwners.set(id, [...(steamOwners.get(id) ?? []), label]);
    for (const id of lib.wishlist) wishers.set(id, [...(wishers.get(id) ?? []), label]);
  }
  // Atualiza as bibliotecas vencidas depois de responder, sem atrasar a página.
  if (accounts.some((a) => isStale(a.checked_at))) after(syncStale);
  return {
    members,
    people,
    libraries,
    steamOwners,
    wishers,
    // voto de quem perdeu o acesso não conta mais
    votes: votes.filter((v) => members.has(v.user_id)),
    games: new Map(games.map((g) => [g.appid, g])),
    owned: new Set([...games.filter((g) => g.purchased).map((g) => g.appid), ...steamOwners.keys()]),
    blocked: new Set(blocked.map((g) => g.appid)),
    allowed: new Set(allowed.map((g) => g.appid)),
  };
});

export type Family = Awaited<ReturnType<typeof family>>;

/** Pode ser sugerido e receber votos? Jogo gratuito não: não há o que decidir comprar. Na busca e na página dele, continua normal. */
export const canShow = (f: Family, checked: Checked) => !checked.game.isFree && canOpen(f, checked);

/** Pode ter página própria? A admin manda mais que o filtro automático. */
export function canOpen(f: Family, checked: Checked) {
  if (f.blocked.has(checked.game.appid)) return false;
  return checked.verdict === "ok" || f.allowed.has(checked.game.appid);
}

export function toCard(f: Family, userId: string, game: Game, reason?: string): CardData {
  const votes = f.votes.filter((v) => v.appid === game.appid);
  return {
    game,
    reason,
    votes: votes.filter((v) => v.weight > 0).length,
    myVote: votes.find((v) => v.user_id === userId)?.weight ?? 0,
    owned: f.owned.has(game.appid),
  };
}

export async function cardsFor(userId: string, appids: number[], withFree = false): Promise<CardData[]> {
  const f = await family();
  const checked = await getChecked(appids.filter((id) => !f.blocked.has(id)));
  return [...checked.values()].filter((c) => (withFree ? canOpen : canShow)(f, c)).map((c) => toCard(f, userId, c.game));
}

export type Tier = "S" | "A" | "B" | "C";

export interface RankedGame extends CardData {
  position: number;
  score: number;
  tier: Tier;
  voters: (Person & { weight: Weight })[];
}

const tierOf = (share: number): Tier => (share >= 0.75 ? "S" : share >= 0.5 ? "A" : share >= 0.25 ? "B" : "C");

/** Soma a força dos votos; "não quero" tira 1. Só entra jogo que alguém quer. A letra vem de quanto isso é do máximo possível (todo mundo "quero muito"). */
export const ranking = cache(async (userId: string): Promise<RankedGame[]> => {
  const f = await family();
  const voted = [...new Set(f.votes.filter((v) => v.weight > 0).map((v) => v.appid))].filter((id) => !f.owned.has(id) && !f.blocked.has(id));
  const checked = await getChecked(voted);
  const max = Math.max(1, f.members.size * 3);
  return [...checked.values()]
    .filter((c) => canShow(f, c))
    .map((c) => {
      const voters = f.votes
        .filter((v) => v.appid === c.game.appid)
        .map((v) => ({ ...f.members.get(v.user_id)!, weight: v.weight }))
        .sort((a, b) => b.weight - a.weight || a.username.localeCompare(b.username, "pt-BR"));
      const score = voters.reduce((sum, v) => sum + v.weight, 0);
      return { ...toCard(f, userId, c.game), score, voters, tier: tierOf(Math.max(0, score) / max), position: 0 };
    })
    .sort((a, b) => b.score - a.score || b.votes - a.votes || a.game.name.localeCompare(b.game.name, "pt-BR"))
    .map((g, i) => ({ ...g, position: i + 1 }));
});

/**
 * "Para você": parte dos jogos em que a pessoa votou ou que recomendou, busca
 * os parecidos na Steam e soma pontos para o que aparece em mais de uma lista.
 */
export async function recommendations(userId: string, count = 36): Promise<{ cards: CardData[]; personal: boolean }> {
  const f = await family();
  const liked = must(
    await db().from("reviews").select("appid, rating").eq("user_id", userId).eq("recommend", true).order("updated_at", { ascending: false }).limit(8),
  ) as { appid: number; rating: number }[];
  const seeds = new Map<number, number>();
  for (const v of f.votes) if (v.user_id === userId && v.weight > 0) seeds.set(v.appid, v.weight);
  for (const r of liked) seeds.set(r.appid, Math.max(seeds.get(r.appid) ?? 0, r.rating * 0.6));
  // Os mais jogados da pessoa na Steam também dizem do que ela gosta.
  const played = f.libraries.find((l) => l.user_id === userId)?.top_played ?? [];
  played.slice(0, 4).forEach((id, i) => seeds.set(id, Math.max(seeds.get(id) ?? 0, 2.2 - i * 0.2)));
  const personal = seeds.size > 0;
  if (!personal) {
    // Ninguém votou ainda: usa os jogos que a família comprou por último.
    [...f.games.values()]
      .filter((g) => g.purchased)
      .sort((a, b) => (b.purchased_at ?? "").localeCompare(a.purchased_at ?? ""))
      .slice(0, 6)
      .forEach((g) => seeds.set(g.appid, 1));
  }
  const top = [...seeds].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 6);
  const lists = await Promise.allSettled(top.map(([appid]) => similarIds(appid)));
  const scores = new Map<number, { score: number; from: number; best: number }>();
  lists.forEach((list, i) => {
    if (list.status === "rejected") return;
    const [seed, weight] = top[i];
    list.value.forEach((appid, rank) => {
      const gain = weight * (30 - rank);
      const entry = scores.get(appid) ?? { score: 0, from: seed, best: 0 };
      entry.score += gain;
      if (gain > entry.best) Object.assign(entry, { best: gain, from: seed });
      scores.set(appid, entry);
    });
  });
  const picks = [...scores]
    .filter(([id]) => !f.owned.has(id) && !f.blocked.has(id) && !seeds.has(id) && !f.votes.some((v) => v.user_id === userId && v.appid === id))
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, count + 12);
  if (!picks.length) {
    const { items } = await queryStore({ sort: 12, count });
    return { cards: items.filter((c) => canShow(f, c)).map((c) => toCard(f, userId, c.game)), personal: false };
  }
  const checked = await getChecked([...picks.map(([id]) => id), ...top.map(([id]) => id)]);
  const cards = picks.flatMap(([id, info]) => {
    const c = checked.get(id);
    if (!c || !canShow(f, c)) return [];
    const origin = checked.get(info.from);
    const seed = origin && canShow(f, origin) ? origin.game.name : undefined;
    return [toCard(f, userId, c.game, seed ? `Parecido com ${seed}` : undefined)];
  });
  return { cards: cards.slice(0, count), personal };
}

/** Jogos que estão na lista de desejos de duas pessoas ou mais e que a família ainda não tem. */
export const sharedWishlist = cache(async (userId: string): Promise<{ cards: CardData[]; people: number }> => {
  const f = await family();
  // Só conta quem tem wishlist visível: uma lista privada impediria o "todo mundo quer" para sempre.
  const people = f.libraries.filter((l) => l.wishlist.length > 0).length;
  const place = (id: number) => f.libraries.reduce((sum, l) => { const i = l.wishlist.indexOf(id); return i < 0 ? sum : sum + i / l.wishlist.length; }, 0);
  const fans = new Map<number, Person[]>();
  for (const { id, username, avatar_url, steam } of f.people)
    for (const game of steam?.wishlist ?? []) fans.set(game, [...(fans.get(game) ?? []), { id, username, avatar_url }]);
  const ids = [...fans]
    .filter(([id, who]) => who.length > 1 && who.length / people >= 0.25 && !f.owned.has(id) && !f.blocked.has(id))
    .map(([id, who]) => ({ id, who, place: place(id) / who.length }))
    .sort((a, b) => b.who.length - a.who.length || a.place - b.place)
    .slice(0, 400);
  const checked = await getChecked(ids.map((i) => i.id));
  const cards = ids.flatMap(({ id, who }) => {
    const c = checked.get(id);
    return c && canShow(f, c) ? [{ ...toCard(f, userId, c.game), wishers: who }] : [];
  }).filter((c) => c.myVote !== -1);
  return { cards, people };
});
