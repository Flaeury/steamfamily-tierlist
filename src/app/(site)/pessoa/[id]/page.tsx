import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Face from "@/components/Face";
import { GridSkeleton } from "@/components/GameCard";
import LoadMore from "@/components/LoadMore";
import ShelfSearch from "@/components/ShelfSearch";
import { wishlistOf } from "@/lib/explore";
import { family, type Family, type FamilyPerson } from "@/lib/family";
import { plural } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { gameCounter, shelfOf } from "@/lib/shelf";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requirePageUser();
  const { id } = await params;
  return { title: (await family()).people.find((p) => p.id === id)?.username ?? "Pessoa" };
}

async function Genres({ f, person }: { f: Family; person: FamilyPerson }) {
  const { genres } = await shelfOf(f, person.steam!.appids);
  if (!genres.length) return null;
  const top = genres.slice(0, 8);
  return (
    <section className="section">
      <div className="section-head"><h2>O que mais compra</h2></div>
      <div className="panel bars">
        {top.map((g) => (
          <div key={g.key} style={{ "--g": g.color, "--w": `${(g.count / top[0].count) * 100}%` } as React.CSSProperties}>
            <span>{g.label}</span><i /><b>{plural(g.count, "jogo", "jogos")}</b>
          </div>
        ))}
        <p className="small muted">Um jogo pode contar em mais de um gênero.</p>
      </div>
    </section>
  );
}

async function Wishlist({ userId, person }: { userId: string; person: FamilyPerson }) {
  const page = await wishlistOf(userId, person.id);
  if (!page.items.length) return <p className="muted">Nenhum jogo aqui. A lista pode estar vazia ou privada na Steam.</p>;
  return <LoadMore first={page.items} next={page.next} query={new URLSearchParams({ pessoa: person.id }).toString()} />;
}

async function Games({ f, person }: { f: Family; person: FamilyPerson }) {
  const { games } = await shelfOf(f, person.steam!.appids);
  return games.length ? <ShelfSearch games={games} /> : <p className="muted">Nenhum jogo aqui. Os “Detalhes dos jogos” podem estar privados na Steam.</p>;
}

export default async function PersonPage({ params }: Props) {
  const user = await requirePageUser();
  const { id } = await params;
  const f = await family();
  const person = f.people.find((p) => p.id === id);
  if (!person) notFound();
  const me = person.id === user.id;
  const votes = f.votes.filter((v) => v.user_id === person.id && v.weight > 0).length;
  const { steam } = person;
  return (
    <>
      <div className="panel person">
        <Face person={person} big />
        <div>
          <h1>{person.username}</h1>
          {steam && steam.name !== person.username && <p className="muted">Na Steam: {steam.name}</p>}
          {steam && <p>{plural((await gameCounter(f))(steam.appids), "jogo", "jogos")} · {plural(steam.wishlist.length, "na wishlist", "na wishlist")}{person.member && ` · ${plural(votes, "voto", "votos")}`}</p>}
        </div>
        {me && <Link href="/perfil" className="vote">Editar perfil</Link>}
      </div>
      {steam ? (
        <>
          <Suspense><Genres f={f} person={person} /></Suspense>
          <section className="section" id="wishlist">
            <div className="section-head"><h2>Wishlist</h2></div>
            <Suspense fallback={<GridSkeleton />}><Wishlist userId={user.id} person={person} /></Suspense>
          </section>
          <section className="section" id="jogos">
            <div className="section-head"><h2>Jogos</h2></div>
            <Suspense fallback={<GridSkeleton />}><Games f={f} person={person} /></Suspense>
          </section>
        </>
      ) : (
        <div className="empty" style={{ marginTop: 16 }}>
          <p>{me ? "Ligue sua conta da Steam para mostrar seus jogos e sua wishlist aqui." : `${person.username} ainda não ligou a conta da Steam. Quando ligar, os jogos e a wishlist aparecem aqui.`}</p>
          {me && <Link href="/perfil#steam" className="vote" data-on="true">Ligar minha Steam</Link>}
        </div>
      )}
    </>
  );
}
