"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, TextField } from "@mui/material";
import { send } from "./api";
import { useToast } from "./Toast";

export default function AllowForm() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const appid = text.match(/app\/(\d+)/)?.[1] ?? text.trim().match(/^\d+$/)?.[0];
    if (!appid) return toast("Cole o link do jogo na Steam ou o número dele", "error");
    setBusy(true);
    try {
      const { name } = await send("/api/admin/games", "POST", { appid, action: "allow" });
      toast(`${name} liberado`);
      setText("");
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="composer" onSubmit={submit}>
      <TextField label="Link do jogo na Steam" value={text} onChange={(e) => setText(e.target.value)} required />
      <Button type="submit" variant="contained" loading={busy}>Liberar jogo</Button>
    </form>
  );
}
