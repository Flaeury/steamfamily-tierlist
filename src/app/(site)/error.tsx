"use client";
import { Button } from "@mui/material";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="empty">
      <h1>Esta página não carregou</h1>
      <p>A Steam ou o banco de dados pode estar fora do ar por um momento. Seus votos continuam salvos.</p>
      <Button variant="contained" onClick={reset}>Tentar de novo</Button>
    </div>
  );
}
