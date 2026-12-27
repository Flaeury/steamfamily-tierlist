"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, TextField } from "@mui/material";
import Art from "./Art";

export interface ShelfGame { appid: number; name: string; cover: string | null; owners: string }
const PAGE = 60;

export default function ShelfSearch({ games }: { games: ShelfGame[] }) {
  const [text, setText] = useState("");
  const [count, setCount] = useState(PAGE);
  const found = useMemo(() => {
    const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const term = plain(text.trim());
    return term ? games.filter((g) => plain(g.name).includes(term)) : games;
  }, [games, text]);
  return (
    <div className="stack">
      <TextField label="Procurar na biblioteca" value={text} onChange={(e) => { setText(e.target.value); setCount(PAGE); }} sx={{ maxWidth: 420 }} />
      {!found.length && <p className="muted">A família não tem nenhum jogo com esse nome.</p>}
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
