import { Suspense } from "react";
import Link from "next/link";
import Art from "@/components/Art";
import Face from "@/components/Face";
import { CardGrid, GridSkeleton } from "@/components/GameCard";
import People from "@/components/People";
import PriceTag from "@/components/PriceTag";
import Talk from "@/components/Talk";
import VoteButton from "@/components/VoteButton";
import { chatPage } from "@/lib/chat";
import { explore } from "@/lib/explore";
import { family, ranking, recommendations, sharedWishlist } from "@/lib/family";
import { recentPosts, type Post } from "@/lib/forum";
import { plural } from "@/lib/format";
import { requirePageUser } from "@/lib/session";

async function Top({ userId }: { userId: string }) {
  const games = await ranking(userId);
  if (!games.length) {
    return (
      <div className="empty">
        <h1>Qual vai ser o próximo jogo da família?</h1>
        <p>Ninguém votou ainda. Ache um jogo, diga o quanto você quer, e o ranking se monta sozinho com os votos de todo mundo.</p>
        <Link href="/explorar" className="vote" data-on="true">Explorar jogos</Link>
      </div>
    );
  }
  const [first, ...rest] = games;
  return (
    <div className="hero">
      <div className="hero-main">
        <Art srcs={[first.game.hero, first.game.header]} name={first.game.name} eager />
        <div className="hero-info">
          <p className="kicker">O mais pedido da família</p>
          <h1><Link href={`/jogo/${first.game.appid}`}>{first.game.name}</Link></h1>
          <div className="hero-row">
            <span className="faces">{first.voters.filter((v) => v.weight > 0).slice(0, 6).map((v) => <Face key={v.id} person={v} />)}</span>
            <span>{plural(first.votes, "pessoa quer", "pessoas querem")}</span>
          </div>
          <div className="hero-row">
            <PriceTag game={first.game} />
            <VoteButton appid={first.game.appid} name={first.game.name} myVote={first.myVote} owned={first.owned} />
          </div>
        </div>
      </div>
      <div className="next">
        <h2>Logo atrás</h2>
        {rest.slice(0, 5).map((g) => (
          <Link key={g.game.appid} href={`/jogo/${g.game.appid}`} className="row-game">
            <span className="pos">{g.position}</span>
            <Art srcs={[g.game.header]} name={g.game.name} />
            <b>{g.game.name}</b>
            <PriceTag game={g.game} />
          </Link>
        ))}
        {!rest.length && <p className="muted">Só um jogo no ranking por enquanto. Vote em mais.</p>}
        <Link href="/ranking" style={{ color: "var(--blue)", padding: "10px 6px" }}>Ver o ranking completo</Link>
      </div>
    </div>
  );
}

async function OnSale({ userId }: { userId: string }) {
  const games = (await ranking(userId)).filter((g) => (g.game.price?.pct ?? 0) > 0).slice(0, 4);
  if (!games.length) return null;
  return (
    <section className="section">
      <div className="section-head"><h2>Do nosso ranking, em promoção agora</h2></div>
      <CardGrid items={games} />
    </section>
  );
}

async function Shared({ userId }: { userId: string }) {
  const { cards } = await sharedWishlist(userId);
  if (!cards.length) return <p className="muted">Nenhum jogo em comum por enquanto. Quando duas pessoas da família tiverem o mesmo jogo na wishlist da Steam, ele aparece aqui.</p>;
  return <CardGrid items={cards.slice(0, 8)} />;
}

async function Everyone() {
  return <People family={await family()} />;
}

async function ForYou({ userId }: { userId: string }) {
  const { cards } = await recommendations(userId);
  return <CardGrid items={cards.slice(0, 8)} />;
}

async function Sales({ userId }: { userId: string }) {
  return <CardGrid items={(await explore(userId, "promocoes", "")).items.filter((i) => !i.owned).slice(0, 8)} />;
}

async function Talks({ userId }: { userId: string }) {
  const [{ messages }, posts] = await Promise.all([chatPage(userId, undefined, 3), recentPosts(2)]);
  return (
    <div className="stack">
      <Link href="/conversas" className="panel peek">
        {!messages.length && <p>O bate-papo da família está vazio. Mande a primeira mensagem.</p>}
        {messages.map((m) => (
          <span key={m.id}><Face person={m.author} /><b>{m.author?.username ?? "Ex-membro"}</b><span>{[m.gameName && `Mandou ${m.gameName}`, m.body].filter(Boolean).join(": ") || "Mandou uma figurinha"}</span></span>
        ))}
        <span className="vote" data-on="true">Abrir o bate-papo</span>
      </Link>
      {posts.length > 0 && <Posts posts={posts} />}
    </div>
  );
}

async function Posts({ posts }: { posts: Post[] }) {
  const f = await family();
  return <Talk posts={posts} names={f.games} />;
}

export default async function Home() {
  const user = await requirePageUser();
  return (
    <>
      <Suspense fallback={<div className="skeleton" style={{ height: 370 }} />}><Top userId={user.id} /></Suspense>
      <Suspense><OnSale userId={user.id} /></Suspense>
      <section className="section">
        <div className="section-head"><h2>Wishlist compartilhada</h2><Link href="/explorar?aba=wishlist">Ver mais</Link></div>
        <Suspense fallback={<GridSkeleton />}><Shared userId={user.id} /></Suspense>
      </section>
      <section className="section">
        <div className="section-head"><h2>Para você, {user.username}</h2><Link href="/explorar?aba=voce">Ver mais</Link></div>
        <Suspense fallback={<GridSkeleton />}><ForYou userId={user.id} /></Suspense>
      </section>
      <section className="section">
        <div className="section-head"><h2>Promoções na Steam</h2><Link href="/explorar?aba=promocoes">Ver mais</Link></div>
        <Suspense fallback={<GridSkeleton />}><Sales userId={user.id} /></Suspense>
      </section>
      <section className="section">
        <div className="section-head"><h2>Quem é da família</h2></div>
        <Suspense fallback={<div className="skeleton" style={{ height: 64 }} />}><Everyone /></Suspense>
      </section>
      <section className="section">
        <div className="section-head"><h2>Últimas conversas</h2><Link href="/conversas">Ver todas</Link></div>
        <Suspense fallback={<div className="skeleton" style={{ height: 160 }} />}><Talks userId={user.id} /></Suspense>
      </section>
    </>
  );
}
