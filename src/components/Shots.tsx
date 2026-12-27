"use client";
import { useState } from "react";

export default function Shots({ shots, name }: { shots: string[]; name: string }) {
  const [i, setI] = useState(0);
  if (!shots.length) return null;
  return (
    <div className="shots">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="shot-main"><img src={shots[i]} alt={`${name}, imagem ${i + 1} de ${shots.length}`} /></div>
      {shots.length > 1 && (
        <div className="shot-strip">
          {shots.map((s, n) => (
            <button key={s} type="button" aria-pressed={n === i} aria-label={`Ver imagem ${n + 1}`} onClick={() => setI(n)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.replace(/\.jpg(\?|$)/, ".600x338.jpg$1")} alt="" loading="lazy" onError={(e) => { if (e.currentTarget.src !== s) e.currentTarget.src = s; }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
