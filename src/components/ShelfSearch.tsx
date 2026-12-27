"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, TextField } from "@mui/material";
import Art from "./Art";
import Carousel from "./Carousel";

export type Group = "familia" | "dono" | "manual" | "sumiu";

const GROUPS: { key: Group; label: string; color: string; about: string }[] = [
  { key: "familia", label: "Toda a família joga", color: "#7bd88f", about: "Estão numa conta ligada e a Steam permite compartilhar." },
  { key: "dono", label: "Só o dono joga", color: "#ffb35c", about: "Alguém comprou, mas a Steam não deixa compartilhar este jogo com a família." },
  { key: "manual", label: "Marcados à mão", color: "#b48cff", about: "Alguém marcou como “já temos” no site, mas não aparecem em nenhuma conta Steam ligada." },
  { key: "sumiu", label: "Fora da loja", color: "#9fb1c1", about: "Estão numa conta ligada, mas a página deles saiu da loja da Steam." },
];

export interface ShelfGame { appid: number; name: string; cover: string | null; owners: string; group: Group }
const PAGE = 60;

export default function ShelfSearch({ games }: { games: ShelfGame[] }) {
  const [text, setText] = useState("");
  const [count, setCount] = useState(PAGE);
  const [group, setGroup] = useState<Group | null>(null);
  const current = GROUPS.find((g) => g.key === group);
  const found = useMemo(() => {
    const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const term = plain(text.trim());
    return games.filter((g) => (!group || g.group === group) && (!term || plain(g.name).includes(term)));
  }, [games, text, group]);
  return (
    <div className="stack">
      <TextField label="Procurar na biblioteca" value={text} onChange={(e) => { setText(e.target.value); setCount(PAGE); }} sx={{ maxWidth: 420 }} />
      <Carousel as="div" className="tabs genres" label="Filtrar a biblioteca">
        {GROUPS.map((g) => ({ ...g, total: games.filter((x) => x.group === g.key).length })).filter((g) => g.total > 0).map((g) => (
          <button key={g.key} type="button" aria-pressed={group === g.key} style={{ "--g": g.color } as React.CSSProperties}
            onClick={() => { setGroup(group === g.key ? null : g.key); setCount(PAGE); }}>{g.label} ({g.total})</button>
        ))}
      </Carousel>
      {current && <p className="muted">{current.about}</p>}
      {!found.length && <p className="muted">Nenhum jogo encontrado aqui.</p>}
      <div className="shelf">
        {found.slice(0, count).map((g) => (
          <Link key={g.appid} href={`/jogo/${g.appid}`} title={g.owners ? `${g.name} (${g.owners})` : g.name} prefetch={false}>
            <Art srcs={[g.cover, `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.appid}/library_600x900.jpg`]} name={g.name} />
          </Link>
        ))}
      </div>
      {found.length > count && <div className="more"><Button variant="outlined" size="large" onClick={() => setCount((c) => c + PAGE)}>Mostrar mais ({found.length - count})</Button></div>}
    </div>
  );
}
