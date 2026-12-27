import type { Metadata } from "next";
import Link from "next/link";
import Art from "@/components/Art";
import { family } from "@/lib/family";
import { plural } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { getChecked } from "@/lib/steam";

export const metadata: Metadata = { title: "Biblioteca" };

export default async function Library() {
  await requirePageUser();
  const f = await family();
  const rows = [...f.games.values()].filter((g) => g.purchased && !f.blocked.has(g.appid));
  // As capas mudam pouco: cache de um dia. Se a Steam falhar, a lista aparece com os nomes.
  const checked = await getChecked(rows.map((g) => g.appid), { revalidate: 86400 }).catch(() => null);
  const games = rows
    .map((row) => ({ row, info: checked?.get(row.appid) }))
    // DLCs e trilhas que entraram antes do filtro novo somem; jogo que saiu da loja continua.
    .filter(({ info, row }) => !info || info.verdict !== "extra" || f.allowed.has(row.appid))
    .sort((a, b) => a.row.name.localeCompare(b.row.name, "pt-BR"));
  return (
    <>
      <div className="page-head">
        <h1>Biblioteca da família</h1>
        <p className="muted">{plural(games.length, "jogo que a gente já tem", "jogos que a gente já tem")}. Eles não entram no ranking nem nas sugestões.</p>
      </div>
      {games.length ? (
        <div className="shelf">
          {games.map(({ row, info }) => (
            <Link key={row.appid} href={`/jogo/${row.appid}`} title={info?.game.name ?? row.name} prefetch={false}>
              <Art srcs={[info?.game.library]} name={info?.game.name ?? row.name} />
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty"><p>Nenhum jogo marcado ainda. Na página de um jogo, use “A família já tem”.</p></div>
      )}
    </>
  );
}
