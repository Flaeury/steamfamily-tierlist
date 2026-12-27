"use client";
import { useState } from "react";
import { Button } from "@mui/material";
import type { CardData } from "@/lib/types";
import { CardGrid } from "./GameCard";
import { useToast } from "./Toast";

export default function LoadMore({ first, next, query }: { first: CardData[]; next: number | null; query: string }) {
  const [extra, setExtra] = useState<CardData[]>([]);
  const [start, setStart] = useState(next);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function load() {
    setBusy(true);
    try {
      const res = await fetch(`/api/explore?${query}&inicio=${start}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setExtra((prev) => [...prev, ...data.items]);
      setStart(data.next);
    } catch (err) {
      toast((err as Error).message || "Não deu para carregar mais jogos.", "error");
    } finally {
      setBusy(false);
    }
  }

  const seen = new Set<number>();
  const items = [...first, ...extra].filter((i) => !seen.has(i.game.appid) && seen.add(i.game.appid));
  return (
    <>
      <CardGrid items={items} />
      {start !== null && (
        <div className="more"><Button variant="outlined" size="large" onClick={load} loading={busy}>Mostrar mais jogos</Button></div>
      )}
    </>
  );
}
