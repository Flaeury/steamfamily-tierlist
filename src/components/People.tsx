import Link from "next/link";
import { plural } from "@/lib/format";
import type { FamilyPerson } from "@/lib/family";
import Carousel from "./Carousel";
import Face from "./Face";

/** Todo mundo da família, cada um com o link do perfil. */
export default function People({ people }: { people: FamilyPerson[] }) {
  return (
    <Carousel className="people" label="Pessoas da família">
      {people.map((p) => (
        <Link key={p.id} href={`/pessoa/${p.id}`}>
          <Face person={p} big />
          <span><b>{p.username}</b><small>{p.steam ? plural(p.steam.appids.length, "jogo", "jogos") : "Sem Steam ligada"}</small></span>
        </Link>
      ))}
    </Carousel>
  );
}
