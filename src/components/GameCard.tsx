import Link from "next/link";
import { plural } from "@/lib/format";
import type { CardData } from "@/lib/types";
import Art from "./Art";
import Face from "./Face";
import PriceTag from "./PriceTag";
import VoteButton from "./VoteButton";

export const reviewTone = (pct: number) => (pct >= 70 ? "good" : pct >= 40 ? "mid" : "bad");

export default function GameCard({ data }: { data: CardData }) {
  const { game } = data;
  return (
    <article className="card">
      <Link href={`/jogo/${game.appid}`} prefetch={false} tabIndex={-1} aria-hidden><Art srcs={[game.header]} name={game.name} /></Link>
      <div className="card-body">
        <div>
          <Link className="card-name" href={`/jogo/${game.appid}`} prefetch={false} title={game.name}>{game.name}</Link>
          {data.reason && <p className="why" title={data.reason}>{data.reason}</p>}
          {data.wishers && (
            <p className="wishers" title={data.wishers.map((p) => p.username).join(", ")}>
              <span className="faces">{data.wishers.slice(0, 6).map((p) => <Link key={p.id} href={`/pessoa/${p.id}`} prefetch={false} aria-label={p.username}><Face person={p} /></Link>)}</span>
              <span className="nowrap">{data.wishers.length} <span className="wide">{data.wishers.length === 1 ? "pessoa " : "pessoas "}</span>{data.wishers.length === 1 ? "quer" : "querem"}</span>
            </p>
          )}
          <p className="score-line">
            {game.review ? <span className={reviewTone(game.review.pct)}>{game.review.pct}% positivas</span> : "Sem avaliações"}
            {data.votes > 0 && ` · ${plural(data.votes, "voto", "votos")}`}
          </p>
        </div>
        <div className="card-foot">
          <PriceTag game={game} />
          {(!game.isFree || data.owned) && <VoteButton appid={game.appid} name={game.name} myVote={data.myVote} owned={data.owned} />}
        </div>
      </div>
    </article>
  );
}

export function CardGrid({ items }: { items: CardData[] }) {
  return <div className="grid">{items.map((item) => <GameCard key={item.game.appid} data={item} />)}</div>;
}

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid" aria-busy="true" aria-label="Carregando jogos">
      {Array.from({ length: count }, (_, i) => <div key={i} className="skeleton" style={{ height: 250 }} />)}
    </div>
  );
}
