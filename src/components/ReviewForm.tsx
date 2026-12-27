"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Rating, TextField } from "@mui/material";
import ThumbUpIcon from "@mui/icons-material/ThumbUpRounded";
import ThumbDownIcon from "@mui/icons-material/ThumbDownRounded";
import { send } from "./api";
import { useToast } from "./Toast";

interface Mine { recommend: boolean; rating: number; body: string }

export default function ReviewForm({ appid, mine }: { appid: number; mine: Mine | null }) {
  const [recommend, setRecommend] = useState<boolean | null>(mine?.recommend ?? null);
  const [rating, setRating] = useState<number | null>(mine?.rating ?? null);
  const [body, setBody] = useState(mine?.body ?? "");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();
  const url = `/api/games/${appid}/reviews`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (recommend === null) return toast("Diga se recomenda a compra ou não", "error");
    if (!rating) return toast("Dê uma nota de 1 a 5", "error");
    setBusy(true);
    try {
      await send(url, "PUT", { recommend, rating, body });
      toast(mine ? "Avaliação atualizada" : "Avaliação publicada");
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await send(url, "DELETE");
      setRecommend(null); setRating(null); setBody("");
      toast("Avaliação apagada");
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel composer" onSubmit={submit}>
      <b>{mine ? "Sua avaliação" : "Vale a pena comprar?"}</b>
      <div className="choice">
        <button type="button" className="yes" aria-pressed={recommend === true} onClick={() => setRecommend(true)}><ThumbUpIcon fontSize="small" /> Recomendo</button>
        <button type="button" className="no" aria-pressed={recommend === false} onClick={() => setRecommend(false)}><ThumbDownIcon fontSize="small" /> Não recomendo</button>
      </div>
      <Rating value={rating} onChange={(_, v) => setRating(v)} size="large" getLabelText={(v) => `${v} de 5`} />
      <TextField label="Por quê? (opcional)" multiline minRows={2} maxRows={10} value={body} onChange={(e) => setBody(e.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }} />
      <div className="hero-row">
        <Button type="submit" variant="contained" loading={busy}>{mine ? "Salvar mudanças" : "Publicar avaliação"}</Button>
        {mine && <Button color="error" onClick={remove} disabled={busy}>Apagar</Button>}
      </div>
    </form>
  );
}
