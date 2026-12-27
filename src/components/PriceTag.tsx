import { brl } from "@/lib/format";
import type { Game } from "@/lib/types";

export default function PriceTag({ game }: { game: Game }) {
  const p = game.price;
  if (!p) {
    const text = game.isFree ? "Gratuito" : game.comingSoon ? "Em breve" : "Sem preço";
    return <span className="price"><span className="val">{text}</span></span>;
  }
  return (
    <span className="price" title="Preço na Steam Brasil">
      {p.pct > 0 && <span className="pct">-{p.pct}%</span>}
      <span className="val">
        {p.pct > 0 && <s>{brl(p.original)}</s>}
        <span className={p.pct > 0 ? "on" : undefined}>{brl(p.final)}</span>
      </span>
    </span>
  );
}
