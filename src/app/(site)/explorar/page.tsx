import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import Carousel from "@/components/Carousel";
import { GridSkeleton } from "@/components/GameCard";
import LoadMore from "@/components/LoadMore";
import { GENRES, TABS } from "@/lib/catalog";
import { explore } from "@/lib/explore";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Explorar" };

async function Results({ userId, tab, genre }: { userId: string; tab: string; genre: string }) {
  const page = await explore(userId, tab, genre);
  if (!page.items.length && tab === "wishlist" && !genre) return <div className="empty"><p>Nenhum jogo em comum por enquanto. Aqui entram os jogos que estão na wishlist da Steam de duas pessoas ou mais e que a família ainda não tem.</p></div>;
  if (!page.items.length) return <div className="empty"><p>Nenhum jogo apareceu aqui agora. Tente outra aba ou outro gênero.</p></div>;
  return (
    <>
      {page.personal === false && !genre && tab === "voce" && (
        <p className="muted" style={{ marginBottom: 14 }}>Você ainda não votou, então as sugestões partem do que a família já tem. Vote em alguns jogos e elas ficam com a sua cara.</p>
      )}
      <LoadMore first={page.items} next={page.next} query={new URLSearchParams({ aba: tab, genero: genre }).toString()} />
    </>
  );
}

export default async function Explore({ searchParams }: { searchParams: Promise<{ aba?: string; genero?: string }> }) {
  const user = await requirePageUser();
  const params = await searchParams;
  const genre = GENRES.find((g) => g.key === params.genero)?.key ?? "";
  const tab = TABS.find((t) => t.key === params.aba)?.key ?? (genre ? "alta" : "voce");
  const href = (aba: string, genero: string) => `/explorar?${new URLSearchParams({ aba, ...(genero ? { genero } : {}) })}`;
  // "Para você" e "Lançamentos" não aceitam gênero; ao escolher um, a aba vira "Em alta".
  const genreTab = tab === "voce" || tab === "lancamentos" ? "alta" : tab;
  return (
    <>
      <div className="page-head"><h1>Explorar</h1><p className="muted small">Os preços dos cartões são da Steam Brasil. Para comparar com outras lojas, abra o jogo.</p></div>
      <Carousel className="tabs" label="Vitrines">
        {TABS.map((t) => (
          <Link key={t.key} href={href(t.key, t.key === "voce" || t.key === "lancamentos" ? "" : genre)} aria-current={t.key === tab ? "page" : undefined}>{t.label}</Link>
        ))}
      </Carousel>
      <Carousel className="tabs genres" label="Gêneros">
        {GENRES.map((g) => (
          <Link key={g.key} href={genre === g.key ? href(genreTab, "") : href(genreTab, g.key)} aria-current={genre === g.key ? "page" : undefined} style={{ "--g": g.color } as React.CSSProperties}>{g.label}</Link>
        ))}
      </Carousel>
      <Suspense key={`${tab}-${genre}`} fallback={<GridSkeleton count={12} />}><Results userId={user.id} tab={tab} genre={genre} /></Suspense>
    </>
  );
}
