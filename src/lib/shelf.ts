import "server-only";
import { GENRES } from "./catalog";
import { db, must } from "./db";
import type { Family } from "./family";
import { getChecked } from "./steam";
import type { ShelfGame } from "@/components/ShelfSearch";

export interface GenreCount { key: string; label: string; color: string; count: number }

/** Capas, tags e tipo de tudo que a família tem. Cache de um dia, com a biblioteca inteira, para todas as páginas usarem o mesmo. */
const shelfInfo = (f: Family) => getChecked([...f.owned], { revalidate: 86400, light: true }).catch(() => null);

/**
 * Quantos jogos de verdade há em cada lista. A lista crua da Steam também traz
 * programas, demos e servidores, que o perfil da Steam não conta como jogo.
 */
export async function gameCounter(f: Family) {
  const checked = await shelfInfo(f);
  return (appids: number[]) => appids.filter((id) => checked?.get(id)?.verdict !== "extra" || f.allowed.has(id)).length;
}

/** Monta a estante de uma lista de jogos e conta os gêneros dela. */
export async function shelfOf(f: Family, appids: number[]) {
  const lists = must(await db().from("steam_accounts").select("games")) as { games: { appid: number; name: string }[] }[];
  const names = new Map<number, string>();
  for (const list of lists) for (const g of list.games) if (g.name) names.set(g.appid, g.name);
  const checked = await shelfInfo(f);
  // Programas, demos, trilhas e DLCs também vêm na lista de cada conta, e não são jogos.
  const isExtra = (id: number) => checked?.get(id)?.verdict === "extra" && !f.allowed.has(id);
  const ids = appids.filter((id) => !f.blocked.has(id) && !isExtra(id));
  const games = ids
    .map((appid): ShelfGame => {
      const info = checked?.get(appid)?.game;
      return {
        appid,
        name: info?.name ?? names.get(appid) ?? f.games.get(appid)?.name ?? `Jogo ${appid}`,
        cover: info?.library ?? null,
        owners: f.steamOwners.get(appid)?.join(", ") ?? "",
        group: !f.steamOwners.has(appid) ? "manual" : !info ? "sumiu" : info.shareable ? "familia" : "dono",
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  // Só as dez tags mais fortes de cada jogo: abaixo disso é detalhe, não gênero.
  const tags = ids.map((id) => checked?.get(id)?.game.tags.slice(0, 10) ?? []);
  const genres: GenreCount[] = GENRES.map(({ key, label, color, tag }) => ({ key, label, color, count: tags.filter((t) => t.includes(tag)).length }))
    .filter((g) => g.count > 0)
    .sort((a, b) => b.count - a.count);
  return { games, genres };
}
