import Link from "next/link";
import { plural } from "@/lib/format";
import type { Family } from "@/lib/family";
import { gameCounter } from "@/lib/shelf";
import Carousel from "./Carousel";
import Face from "./Face";

/** Todo mundo da família, cada um com o link do perfil. */
export default async function People({ family }: { family: Family }) {
  const count = await gameCounter(family);
  return (
    <Carousel className="people" label="Pessoas da família">
      {family.people.map((p) => (
        <Link key={p.id} href={`/pessoa/${p.id}`}>
          <Face person={p} big />
          <span><b>{p.username}</b><small>{p.steam ? plural(count(p.steam.appids), "jogo", "jogos") : "Sem Steam ligada"}</small></span>
        </Link>
      ))}
    </Carousel>
  );
}
