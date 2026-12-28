"use client";
import { useEffect, useState } from "react";
import SearchIcon from "@mui/icons-material/SearchRounded";
import type { CardData } from "@/lib/types";
import { chatStore } from "./chat-store";
import Art from "./Art";
import PriceTag from "./PriceTag";

/** Escolher um jogo para mandar: busca ou, sem texto, os mais pedidos. */
export default function GamePicker({ onPick }: { onPick: (card: CardData) => void }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState<CardData[] | null>(null);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState(chatStore.suggestions);
  const term = text.trim();
  // Só busca as sugestões quando a pessoa abre esta parte, para não atrasar a conversa.
  useEffect(() => {
    let alive = true;
    fetch("/api/chat?sugestoes=1").then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] })).then(({ items }) => {
      if (items.length) chatStore.suggestions = items;
      if (alive) setSuggestions((now) => (items.length ? items : now ?? []));
    });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    setError("");
    setFound(null);
    if (term.length < 2) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: abort.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setFound(data.items);
      } catch (err) {
        if (!abort.signal.aborted) setError((err as Error).message || "A busca falhou. Tente de novo.");
      }
    }, 280);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [term]);
  const list = term.length < 2 ? suggestions : found;
  return (
    <div className="picker">
      <div className="search">
        <SearchIcon className="lens" />
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Qual jogo?" aria-label="Buscar um jogo para mandar" autoComplete="off" maxLength={60} />
      </div>
      {error ? <p role="alert">{error}</p> : !list ? <p>{term.length < 2 ? "Carregando sugestões…" : "Buscando…"}</p> : !list.length ? <p>{term.length < 2 ? "Digite o nome do jogo." : "Nenhum jogo com esse nome."}</p> : (
        <div className="picker-list">
          {term.length < 2 && <p>Os mais pedidos do nosso ranking</p>}
          {list.map((c) => (
            <button key={c.game.appid} type="button" onClick={() => onPick(c)}>
              <Art srcs={[c.game.header]} name={c.game.name} /><b>{c.game.name}</b><PriceTag game={c.game} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
