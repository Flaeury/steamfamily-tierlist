import type { Metadata } from "next";
import Link from "next/link";
import Talk from "@/components/Talk";
import { family } from "@/lib/family";
import { recentPosts } from "@/lib/forum";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Conversas" };

export default async function Talks() {
  await requirePageUser();
  const [posts, f] = await Promise.all([recentPosts(40), family()]);
  return (
    <>
      <div className="page-head"><h1>Conversas</h1><p className="muted">O que a família anda falando dos jogos, do mais novo para o mais antigo.</p></div>
      {posts.length ? <Talk posts={posts} names={f.games} /> : (
        <div className="empty"><p>Nenhuma conversa ainda. Cada jogo tem a sua: abra um e escreva o que achou.</p><Link href="/ranking" className="vote" data-on="true">Ver o ranking</Link></div>
      )}
    </>
  );
}
