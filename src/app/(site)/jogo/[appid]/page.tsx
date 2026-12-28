import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Rating } from "@mui/material";
import Art from "@/components/Art";
import ConfirmButton from "@/components/ConfirmButton";
import Face from "@/components/Face";
import { CardGrid, GridSkeleton, reviewTone } from "@/components/GameCard";
import Prices from "@/components/Prices";
import PriceTag from "@/components/PriceTag";
import ReviewForm from "@/components/ReviewForm";
import ShareGame from "@/components/ShareGame";
import Shots from "@/components/Shots";
import Thread from "@/components/Thread";
import Who from "@/components/Who";
import VoteButton from "@/components/VoteButton";
import VoteIcon from "@/components/VoteIcon";
import { voteLabel } from "@/lib/catalog";
import { canOpen, cardsFor, family, toCard } from "@/lib/family";
import { postsOf, reviewsOf } from "@/lib/forum";
import { dateTime, plural, shortDate } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { getGame, similarIds, tagNames } from "@/lib/steam";
import type { Game } from "@/lib/types";

type Props = { params: Promise<{ appid: string }> };

const parse = (value: string) => (/^[1-9]\d{0,9}$/.test(value) && Number(value) <= 2_147_483_647 ? Number(value) : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = await requirePageUser();
  const appid = parse((await params).appid);
  if (!user || !appid) return { title: "Jogo" };
  const [f, item] = await Promise.all([family(), getGame(appid).catch(() => null)]);
  return { title: item && (canOpen(f, item) || f.owned.has(appid)) ? item.game.name : "Jogo" };
}

async function Tags({ tags }: { tags: number[] }) {
  const names = await tagNames();
  const list = tags.map((t) => names.get(t)).filter(Boolean).slice(0, 8);
  return list.length ? <div className="chips">{list.map((t) => <span key={t}>{t}</span>)}</div> : null;
}

async function Similar({ appid, userId }: { appid: number; userId: string }) {
  const cards = await similarIds(appid).then((ids) => cardsFor(userId, ids)).catch(() => []);
  const items = cards.filter((c) => !c.owned && c.game.appid !== appid).slice(0, 8);
  if (!items.length) return null;
  return <section className="section"><div className="section-head"><h2>Parecidos com este</h2></div><CardGrid items={items} /></section>;
}

async function Reviews({ appid, userId }: { appid: number; userId: string }) {
  const reviews = await reviewsOf(appid);
  const mine = reviews.find((r) => r.user_id === userId) ?? null;
  const yes = reviews.filter((r) => r.recommend).length;
  const share = reviews.length ? Math.round((yes / reviews.length) * 100) : 0;
  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  return (
    <section className="section" id="avaliacoes">
      <div className="section-head"><h2>O que a família acha</h2></div>
      <div className="stack">
        {reviews.length > 0 && (
          <div className="panel verdict">
            <span className={`num ${reviewTone(share)}`}>{share}%</span>
            <div>
              <b>{yes} de {plural(reviews.length, "pessoa recomenda", "pessoas recomendam")} a compra</b>
              <div className="hero-row small muted"><Rating value={average} precision={0.1} readOnly size="small" /> média {average.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} de 5</div>
              <div className="meter"><i style={{ width: `${share}%` }} /></div>
            </div>
          </div>
        )}
        <ReviewForm key={mine?.updated_at ?? "nova"} appid={appid} mine={mine && { recommend: mine.recommend, rating: mine.rating, body: mine.body }} />
        {reviews.filter((r) => r.user_id !== userId).map((r) => (
          <article key={r.id} className="item">
            <div className="item-head">
              <Who person={r.author} /><Rating value={r.rating} readOnly size="small" />
              <time dateTime={r.updated_at}>{dateTime(r.updated_at)}</time>
              <span className={`rec ${r.recommend ? "yes" : "no"}`}>{r.recommend ? "Recomenda" : "Não recomenda"}</span>
            </div>
            {r.body && <p className="body-text">{r.body}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

async function Talks({ appid, me }: { appid: number; me: { id: string; is_admin: boolean } }) {
  const posts = await postsOf(appid);
  return (
    <section className="section" id="conversa">
      <div className="section-head"><h2>Conversa{posts.length > 0 && ` (${posts.length})`}</h2></div>
      <Thread appid={appid} posts={posts} me={{ id: me.id, is_admin: me.is_admin }} />
    </section>
  );
}

const bare = (appid: number, name: string): Game => ({
  appid, name, header: null, library: null, hero: null, price: null, isFree: false, comingSoon: false, releaseAt: null,
  review: null, tags: [], description: "", developers: [], publishers: [], screenshots: [], shareable: false,
});

export default async function GamePage({ params }: Props) {
  const user = await requirePageUser();
  const appid = parse((await params).appid);
  if (!appid) notFound();
  const [f, item] = await Promise.all([family(), getGame(appid)]);
  const owned = f.owned.has(appid);
  if (f.blocked.has(appid)) notFound();
  if (item ? !canOpen(f, item) && !owned : !owned) notFound();
  // Jogo que a família tem mas saiu da loja: mostra só o nome, sem quebrar.
  const game = item?.game ?? bare(appid, f.games.get(appid)?.name ?? "Jogo");
  const card = toCard(f, user.id, game);
  const steamOwners = f.steamOwners.get(appid);
  const wishers = f.fans.get(appid);
  const voters = f.votes.filter((v) => v.appid === appid).sort((a, b) => b.weight - a.weight);

  return (
    <>
      <div className="page-head"><h1>{game.name}</h1></div>
      <div className="game">
        <div className="game-media">
          {game.screenshots.length ? <Shots shots={game.screenshots} name={game.name} /> : <Art srcs={[game.hero, game.header]} name={game.name} eager />}
        </div>
        <aside className="side">
          <div className="panel stack">
            <div className="side-cover"><Art srcs={[game.header]} name={game.name} eager /></div>
            {!owned && game.isFree ? <p className="muted">Este jogo é gratuito, então não entra na votação. É só baixar na Steam.</p> : owned ? <VoteButton appid={appid} name={game.name} myVote={card.myVote} owned /> : <VoteButton appid={appid} name={game.name} myVote={card.myVote} owned={false} layout="segmented" />}
            {!owned && !game.isFree && voters.length > 0 && (
              <div className="voters">
                {voters.map((v) => <div key={v.user_id}><Face person={f.members.get(v.user_id) ?? null} /><span><Link href={`/pessoa/${v.user_id}`}>{f.members.get(v.user_id)?.username}</Link></span><span className="voter-w"><VoteIcon weight={v.weight} />{voteLabel(v.weight)}</span></div>)}
              </div>
            )}
            <ShareGame appid={appid} name={game.name} />
            {wishers && (
              <p className="wishers">
                <span className="faces">{wishers.map((p) => <Link key={p.id} href={`/pessoa/${p.id}`} aria-label={p.username}><Face person={p} /></Link>)}</span>
                Na wishlist
              </p>
            )}
            {steamOwners ? <p className="small muted">Na conta Steam de {steamOwners.join(", ")}{item && !game.shareable && ". Este jogo não entra no compartilhamento familiar: só joga quem comprou."}</p> : (
            <ConfirmButton
              fullWidth variant="outlined" color={owned ? "error" : "primary"} label={owned ? "Tirar da biblioteca" : "A família já tem"}
              url="/api/library" method="PUT" body={{ appid, owned: !owned }} done={owned ? "Tirado da biblioteca" : "Agora está na biblioteca da família"}
              confirm={owned
                ? { title: `Tirar ${game.name} da biblioteca?`, text: "O jogo volta a poder receber votos e aparecer nas sugestões." }
                : { title: `A família já tem ${game.name}?`, text: "Ele sai do ranking e vai para a biblioteca. Dá para desfazer depois." }}
            />
            )}
          </div>
          <div className="panel stack">
            <h2>Preços</h2>
            <p className="small muted" style={{ marginBottom: -6 }}>Na Steam Brasil</p>
            <div className="hero-row" style={{ justifyContent: "space-between" }}>
              <PriceTag game={game} />
              <Button component="a" href={`https://store.steampowered.com/app/${appid}`} target="_blank" rel="noopener noreferrer">Ver na Steam</Button>
            </div>
            {game.price?.endsAt && game.price.pct > 0 && <p className="small muted">Promoção até {shortDate(game.price.endsAt)}</p>}
            <Suspense fallback={<div className="skeleton" style={{ height: 120 }} />}><Prices game={game} /></Suspense>
          </div>
          <div className="panel stack">
            {game.description && <p className="desc">{game.description}</p>}
            <dl className="facts">
              {game.review && <><dt>Na Steam</dt><dd className={reviewTone(game.review.pct)}>{game.review.label} ({game.review.pct}% de {game.review.count.toLocaleString("pt-BR")})</dd></>}
              {game.releaseAt && <><dt>{game.comingSoon ? "Previsto" : "Lançado"}</dt><dd>{shortDate(game.releaseAt)}</dd></>}
              {game.developers.length > 0 && <><dt>Feito por</dt><dd>{game.developers.join(", ")}</dd></>}
              {game.publishers.length > 0 && <><dt>Publicado por</dt><dd>{game.publishers.join(", ")}</dd></>}
            </dl>
            <Suspense><Tags tags={game.tags} /></Suspense>
            {user.is_admin && (
              <ConfirmButton label="Bloquear este jogo" color="error" url="/api/admin/games" method="POST" body={{ appid, action: "block" }} done="Jogo bloqueado"
                confirm={{ title: `Bloquear ${game.name}?`, text: "Ele some do site para todo mundo. Você pode desbloquear na Administração." }} />
            )}
          </div>
        </aside>
        <div className="game-talk">
          <Suspense fallback={<div className="skeleton section" style={{ height: 220 }} />}><Reviews appid={appid} userId={user.id} /></Suspense>
          <Suspense fallback={<div className="skeleton section" style={{ height: 160 }} />}><Talks appid={appid} me={user} /></Suspense>
        </div>
      </div>
      <Suspense fallback={<section className="section"><GridSkeleton count={4} /></section>}><Similar appid={appid} userId={user.id} /></Suspense>
    </>
  );
}
