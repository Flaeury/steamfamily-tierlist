import type { Metadata } from "next";
import Link from "next/link";
import Chat from "@/components/Chat";
import Talk from "@/components/Talk";
import { chatPage, familyStickers } from "@/lib/chat";
import { family, ranking } from "@/lib/family";
import { recentPosts } from "@/lib/forum";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Conversas" };

export default async function Talks({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const user = await requirePageUser();
  const games = (await searchParams).aba === "jogos";
  const tabs = (
    <nav className="tabs" aria-label="Conversas" style={{ margin: "0 0 12px", padding: 0 }}>
      <Link href="/conversas" aria-current={games ? undefined : "page"}>Bate-papo</Link>
      <Link href="/conversas?aba=jogos" aria-current={games ? "page" : undefined}>Nos jogos</Link>
    </nav>
  );
  if (games) {
    const [posts, f] = await Promise.all([recentPosts(40), family()]);
    return (
      <>
        {tabs}
        <p className="muted" style={{ marginBottom: 14 }}>O que a família comentou na página de cada jogo, do mais novo para o mais antigo.</p>
        {posts.length ? <Talk posts={posts} names={f.games} /> : (
          <div className="empty"><p>Nenhum comentário ainda. Abra um jogo e escreva o que achou.</p><Link href="/ranking" className="vote" data-on="true">Ver o ranking</Link></div>
        )}
      </>
    );
  }
  // Se a Steam falhar, a conversa abre mesmo assim, só sem as sugestões.
  const [first, stickers, top] = await Promise.all([chatPage(user.id), familyStickers(), ranking(user.id).catch(() => [])]);
  const suggestions = top.slice(0, 12).map(({ game, myVote, votes, owned }) => ({ game, myVote, votes, owned }));
  return <>{tabs}<Chat first={first} me={{ id: user.id, is_admin: user.is_admin }} stickers={stickers} suggestions={suggestions} /></>;
}
