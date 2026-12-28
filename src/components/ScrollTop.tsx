"use client";
import { useLayoutEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Registrado ao carregar o arquivo, e não num efeito: precisa rodar antes do ouvinte do Next,
// que troca a página dentro do próprio evento.
let back = false;
if (typeof window !== "undefined") window.addEventListener("popstate", () => { back = true; }, true);

/** Toda troca de página ou de aba começa do topo. No botão voltar, o navegador devolve a posição anterior. */
export default function ScrollTop() {
  const path = usePathname();
  const query = useSearchParams().toString();
  const first = useRef(true);
  useLayoutEffect(() => {
    const skip = first.current || back || !!window.location.hash;
    first.current = false;
    back = false;
    if (skip) return;
    const top = () => window.scrollTo({ top: 0, behavior: "instant" });
    top();
    const frame = requestAnimationFrame(top); // depois do ajuste de rolagem do próprio Next
    return () => cancelAnimationFrame(frame);
  }, [path, query]);
  return null;
}
