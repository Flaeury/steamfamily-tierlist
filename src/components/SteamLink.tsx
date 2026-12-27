"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, TextField } from "@mui/material";
import { send } from "./api";
import { useToast } from "./Toast";

/** Campo para ligar uma conta da Steam: a própria (perfil) ou de alguém da família (admin). */
export default function SteamLink({ admin }: { admin?: boolean }) {
  const [profile, setProfile] = useState("");
  const [busy, setBusy] = useState(false);
  const [closed, setClosed] = useState("");
  const router = useRouter();
  const toast = useToast();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setClosed("");
    try {
      const r = await send(admin ? "/api/admin/steam" : "/api/auth/steam", admin ? "POST" : "PUT", { profile });
      if (r.status === "ok") toast(`${r.name || "Conta"} ligada: ${r.count} jogos`);
      else if (r.status === "privada") setClosed(r.name || "Essa conta");
      else toast("A conta foi salva, mas a Steam não respondeu. Tentaremos de novo sozinhos.", "error");
      setProfile("");
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="composer" onSubmit={submit}>
      {closed && <Alert severity="warning">{closed} foi salva, mas os jogos estão privados. Na Steam: Editar perfil, Privacidade, e deixe “Detalhes dos jogos” como Público.</Alert>}
      <TextField label="Link do perfil na Steam" placeholder="https://steamcommunity.com/profiles/7656…" helperText="Copie o endereço inteiro do perfil, não o nome." value={profile} onChange={(e) => setProfile(e.target.value)} slotProps={{ htmlInput: { maxLength: 200, autoCapitalize: "none", autoCorrect: "off", spellCheck: false } }} required />
      <Button type="submit" variant="contained" loading={busy}>{admin ? "Adicionar conta" : "Ligar minha conta"}</Button>
    </form>
  );
}
