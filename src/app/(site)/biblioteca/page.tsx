import type { Metadata } from "next";
import Link from "next/link";
import People from "@/components/People";
import ShelfSearch from "@/components/ShelfSearch";
import { family } from "@/lib/family";
import { plural } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { shelfOf } from "@/lib/shelf";

export const metadata: Metadata = { title: "Biblioteca" };

export default async function Library() {
  const user = await requirePageUser();
  const f = await family();
  const { games } = await shelfOf(f, [...f.owned]);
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
      <People people={f.people} />
      {games.length ? <ShelfSearch games={games} /> : <div className="empty"><p>Nenhum jogo ainda. Ligue as contas da Steam da família ou marque “A família já tem” na página de um jogo.</p></div>}
    </>
  );
}
