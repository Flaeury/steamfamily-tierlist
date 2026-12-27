"use client";
import { useEffect, useRef, useState } from "react";

/** Capa do jogo. Se uma imagem falhar tenta a próxima; se todas falharem, mostra o nome. */
export default function Art({ srcs, name, eager }: { srcs: (string | null | undefined)[]; name: string; eager?: boolean }) {
  const list = srcs.filter((s): s is string => !!s);
  const [index, setIndex] = useState(0);
  const ref = useRef<HTMLImageElement>(null);
  const src = list[index];
  // A imagem pode falhar antes de a página ficar interativa; aí o onError não dispara.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setIndex((i) => i + 1);
  }, [src]);
  return (
    <span className="art">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- a CDN da Steam já entrega no tamanho certo
        <img ref={ref} src={src} alt={name} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setIndex((i) => i + 1)} />
      ) : (
        <span className="noart">{name}</span>
      )}
    </span>
  );
}
