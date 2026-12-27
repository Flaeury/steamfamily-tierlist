"use client";
import { useState } from "react";
import { Button } from "@mui/material";
import type { CardData } from "@/lib/types";
import { CardGrid } from "./GameCard";

const PAGE = 24;

/** Grade que mostra um pedaço por vez de uma lista já carregada. */
export default function GridMore({ items }: { items: CardData[] }) {
  const [count, setCount] = useState(PAGE);
  return (
    <>
      <CardGrid items={items.slice(0, count)} />
      {items.length > count && <div className="more"><Button variant="outlined" size="large" onClick={() => setCount((c) => c + PAGE)}>Mostrar mais ({items.length - count})</Button></div>}
    </>
  );
}
