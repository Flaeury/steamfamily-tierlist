import type { Metadata } from "next";
import Link from "next/link";
import Art from "@/components/Art";
import Face from "@/components/Face";
import PriceTag from "@/components/PriceTag";
import VoteButton from "@/components/VoteButton";
import VoteIcon from "@/components/VoteIcon";
import { VOTES, voteLabel } from "@/lib/catalog";
import { family, ranking, type Tier } from "@/lib/family";
import { money, plural } from "@/lib/format";
import { ggDeals } from "@/lib/prices";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Ranking" };

const TIERS: { key: Tier; label: string; color: string }[] = [
  { key: "S", label: "Tem que comprar", color: "#ff7f7f" },
  { key: "A", label: "Muito cotado", color: "#ffbf7f" },
  { key: "B", label: "Tem torcida", color: "#ffe97a" },
  { key: "C", label: "Na lista", color: "#8fe08f" },
];

export default async function Ranking() {
  const user = await requirePageUser();
  const [games, f] = await Promise.all([ranking(user.id), family()]);
  const best = await ggDeals(games.map((g) => g.game.appid));
  return (
    <>
      <div className="page-head">
        <h1>Ranking da família</h1>
        <div className="legend">{[...VOTES].reverse().map((v) => <span key={v.weight}><VoteIcon weight={v.weight} />{v.label} {v.hint}</span>)}</div>
        <p className="muted">A letra mostra o quanto o jogo chegou perto de todo mundo querer muito.</p>
      </div>
      <div className="tiers">
        {TIERS.map((t) => {
          const list = games.filter((g) => g.tier === t.key);
          return (
            <div key={t.key} className="tier" style={{ "--t": t.color } as React.CSSProperties}>
              <div className="tier-tag"><b>{t.key}</b><span>{t.label}</span></div>
              <div className="tier-games">
                {list.map((g) => <Link key={g.game.appid} href={`/jogo/${g.game.appid}`} title={g.game.name}><Art srcs={[g.game.header]} name={g.game.name} /></Link>)}
                {!list.length && <p>Nenhum jogo aqui ainda.</p>}
              </div>
            </div>
          );
        })}
      </div>
      <section className="section">
        <div className="section-head"><h2>Posição por posição</h2><span className="muted small">{plural(f.members.size, "pessoa na família", "pessoas na família")}</span></div>
        {!games.length && <div className="empty"><p>Ninguém votou ainda.</p><Link href="/explorar" className="vote" data-on="true">Explorar jogos</Link></div>}
        <div className="board">
          {games.map((g) => {
            const deal = best.get(g.game.appid);
            const cheaper = deal?.amount != null && deal.currency === "BRL" && g.game.price && deal.amount * 100 < g.game.price.final - 1;
            return (
              <div key={g.game.appid} className="board-row">
                <span className="pos">{g.position}</span>
                <Link href={`/jogo/${g.game.appid}`} tabIndex={-1} aria-hidden><Art srcs={[g.game.header]} name={g.game.name} /></Link>
                <div className="board-mid">
                  <Link href={`/jogo/${g.game.appid}`}>{g.game.name}</Link>
                  <div className="hero-row small muted">
                    <span className="faces" title={g.voters.map((v) => `${v.username}: ${voteLabel(v.weight)}`).join("\n")}>{g.voters.filter((v) => v.weight > 0).slice(0, 8).map((v) => <Link key={v.id} href={`/pessoa/${v.id}`} aria-label={v.username}><Face person={v} /></Link>)}</span>
                    {plural(g.score, "ponto", "pontos")}
                    {g.voters.length > g.votes && <span className="nope"><VoteIcon weight={-1} />{plural(g.voters.length - g.votes, "não quer", "não querem")}</span>}
                  </div>
                </div>
                <div className="board-price">
                  <PriceTag game={g.game} />
                  {cheaper && <a className="deal" href={deal.url} target="_blank" rel="noopener noreferrer">{money(deal.amount!, "BRL")} no GG.deals</a>}
                </div>
                <VoteButton appid={g.game.appid} name={g.game.name} myVote={g.myVote} owned={g.owned} />
              </div>
            );
          })}
        </div>
        {best.size > 0 && <p className="muted small" style={{ marginTop: 14 }}>Preços de outras lojas: <a href="https://gg.deals/" target="_blank" rel="noopener noreferrer" style={{ color: "var(--blue)" }}>GG.deals</a></p>}
      </section>
    </>
  );
}
