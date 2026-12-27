import type { Metadata } from "next";
import Link from "next/link";
import ShelfSearch, { type ShelfGame } from "@/components/ShelfSearch";
import { db, must } from "@/lib/db";
import { family } from "@/lib/family";
import { plural } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { getChecked } from "@/lib/steam";

export const metadata: Metadata = { title: "Biblioteca" };

export default async function Library() {
  const user = await requirePageUser();
  const [f, lists] = await Promise.all([
    family(),
    db().from("steam_accounts").select("id, games").then((r) => must(r) as { id: string; games: { appid: number; name: string }[] }[]),
  ]);
  const names = new Map<number, string>();
  for (const list of lists) for (const g of list.games) if (g.name) names.set(g.appid, g.name);
  // Capas de todos: cache de um dia. Se a Steam falhar, aparecem os nomes.
  const checked = await getChecked([...f.owned], { revalidate: 86400, light: true }).catch(() => null);
  // Programas, demos, trilhas e DLCs também vêm na lista de cada conta, e não são jogos.
  const isExtra = (id: number) => checked?.get(id)?.verdict === "extra" && !f.allowed.has(id);
  const games: ShelfGame[] = [...f.owned]
    .filter((id) => !f.blocked.has(id) && !isExtra(id))
    .map((appid): ShelfGame => {
      const info = checked?.get(appid)?.game;
      return { appid, name: info?.name ?? names.get(appid) ?? f.games.get(appid)?.name ?? `Jogo ${appid}`, cover: info?.library ?? null, owners: f.steamOwners.get(appid)?.join(", ") ?? "", group: !f.steamOwners.has(appid) ? "manual" : !info ? "sumiu" : info.shareable ? "familia" : "dono" };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const linked = f.libraries.some((l) => l.user_id === user.id);
  return (
    <>
      <div className="page-head">
        <h1>Biblioteca da família</h1>
        <p className="muted">{plural(games.length, "jogo que a gente já tem", "jogos que a gente já tem")}. Eles não entram no ranking nem nas sugestões.</p>
      </div>
      {!linked && (
        <div className="panel hero-row" style={{ marginBottom: 16 }}>
          <p style={{ flex: "1 1 240px" }}>Ligue sua conta da Steam e seus jogos entram aqui sozinhos.</p>
          <Link href="/perfil#steam" className="vote" data-on="true">Ligar minha Steam</Link>
        </div>
      )}
      {games.length ? <ShelfSearch games={games} /> : <div className="empty"><p>Nenhum jogo ainda. Ligue as contas da Steam da família ou marque “A família já tem” na página de um jogo.</p></div>}
    </>
  );
}
