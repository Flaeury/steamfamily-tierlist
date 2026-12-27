"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import ChevronLeft from "@mui/icons-material/ChevronLeftRounded";
import ChevronRight from "@mui/icons-material/ChevronRightRounded";

/** Faixa que rola para os lados, com setas que só aparecem quando há mais itens naquela direção. */
export default function Carousel({ className, label, as: Tag = "nav", children }: { className: string; label: string; as?: "nav" | "div"; children: React.ReactNode }) {
  const ref = useRef<HTMLElement | null>(null);
  const [more, setMore] = useState({ left: false, right: false });
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Deixa o item escolhido à vista, sem mexer na rolagem da página.
    const chosen = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (chosen) el.scrollLeft = chosen.offsetLeft - (el.clientWidth - chosen.offsetWidth) / 2;
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [measure, children]);
  const move = (side: 1 | -1) => ref.current?.scrollBy({ left: side * ref.current.clientWidth * 0.7, behavior: "smooth" });
  return (
    <div className="car" data-left={more.left || undefined} data-right={more.right || undefined}>
      <Tag ref={ref as React.Ref<never>} className={className} aria-label={label} role={Tag === "div" ? "group" : undefined} onScroll={measure}>{children}</Tag>
      {more.left && <button type="button" className="car-go left" onClick={() => move(-1)} aria-label="Ver anteriores"><ChevronLeft /></button>}
      {more.right && <button type="button" className="car-go right" onClick={() => move(1)} aria-label="Ver mais opções"><ChevronRight /></button>}
    </div>
  );
}
