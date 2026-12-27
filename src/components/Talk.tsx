import Link from "next/link";
import { dateTime } from "@/lib/format";
import type { Post } from "@/lib/forum";
import { getChecked } from "@/lib/steam";
import Art from "./Art";
import Face from "./Face";

export default async function Talk({ posts, names }: { posts: Post[]; names: Map<number, { name: string }> }) {
  const games = await getChecked(posts.map((p) => p.appid)).catch(() => null);
  return (
    <div className="stack">
      {posts.map((p) => {
        const game = games?.get(p.appid)?.game;
        const name = game?.name ?? names.get(p.appid)?.name ?? "Jogo";
        return (
          <Link key={p.id} href={`/jogo/${p.appid}#conversa`} className="talk">
            <Art srcs={[game?.header]} name={name} />
            <div className="talk-body">
              <b>{name}</b>
              <p className="clip">{p.body}</p>
              <div className="item-head small muted"><Face person={p.author} /><span>{p.author?.username ?? "Ex-membro"}</span><time>{dateTime(p.created_at)}</time></div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
