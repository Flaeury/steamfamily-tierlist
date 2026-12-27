"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SearchIcon from "@mui/icons-material/SearchRounded";
import type { CardData } from "@/lib/types";
import Art from "./Art";
import PriceTag from "./PriceTag";

export default function Search() {
  const [text, setText] = useState("");
  const [items, setItems] = useState<CardData[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const term = text.trim();

  useEffect(() => {
    setActive(-1);
    setError("");
    if (term.length < 2) return setItems(null);
    const abort = new AbortController();
    // Espera a pessoa parar de digitar e cancela a busca anterior.
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: abort.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setItems(data.items);
      } catch (err) {
        if (!abort.signal.aborted) setError((err as Error).message || "A busca falhou. Tente de novo.");
      }
    }, 280);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [term]);

  useEffect(() => {
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const pick = () => { setOpen(false); setText(""); };

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") return setOpen(false);
    if (!items?.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)); }
    if (e.key === "Enter") { router.push(`/jogo/${items[Math.max(active, 0)].game.appid}`); pick(); }
  }

  return (
    <div className="search" ref={box} role="search">
      <SearchIcon className="lens" />
      <input type="search" value={text} placeholder="Buscar um jogo" aria-label="Buscar um jogo" autoComplete="off" enterKeyHint="search" maxLength={60}
        onChange={(e) => { setText(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown} />
      {open && term.length >= 2 && (
        <div className="results">
          {error ? <p role="alert">{error}</p>
            : !items ? <p>Buscando…</p>
            : items.length === 0 ? <p>Nenhum jogo com esse nome. DLCs, trilhas sonoras e jogos adultos não aparecem aqui.</p>
            : items.map((d, i) => (
              <Link key={d.game.appid} href={`/jogo/${d.game.appid}`} data-active={i === active} onClick={pick}>
                <Art srcs={[d.game.header]} name={d.game.name} />
                <b>{d.game.name}</b>
                <PriceTag game={d.game} />
              </Link>
            ))}
        </div>
      )}
    </div>
  );
}
