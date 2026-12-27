"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, TextField } from "@mui/material";
import type { CurrentUser } from "@/lib/session";
import { send } from "./api";
import Face from "./Face";
import { useToast } from "./Toast";

/** Recorta no quadrado e reduz para 256px antes de enviar: fica leve e sem os dados da foto (como localização). */
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file).catch(() => { throw new Error("Não consegui abrir essa imagem. Tente JPG ou PNG."); });
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  canvas.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.88));
  if (!blob) throw new Error("Não consegui preparar essa imagem.");
  return blob;
}

export default function Profile({ user }: { user: CurrentUser }) {
  const [name, setName] = useState(user.username);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState("");
  const router = useRouter();
  const toast = useToast();

  async function run(key: string, job: () => Promise<void>, done: string) {
    setBusy(key);
    try {
      await job();
      toast(done);
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy("");
    }
  }

  return (
    <div style={{ maxWidth: 560 }}>
      <div className="page-head"><h1>Meu perfil</h1></div>
      <div className="stack">
        <div className="panel hero-row">
          <span style={{ zoom: 2 }}><Face person={user} big /></span>
          <Button component="label" variant="outlined" loading={busy === "avatar"}>
            Trocar avatar
            <input type="file" accept="image/*" hidden onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) run("avatar", async () => {
                const form = new FormData();
                form.append("avatar", await shrink(file), "avatar.jpg");
                await send("/api/auth/avatar", "POST", form);
              }, "Avatar atualizado");
            }} />
          </Button>
        </div>
        <form className="panel composer" onSubmit={(e) => { e.preventDefault(); run("name", () => send("/api/auth/profile", "PATCH", { username: name }), "Nome atualizado. Use o novo para entrar."); }}>
          <h2>Nome</h2>
          <TextField label="Nome de usuário" value={name} onChange={(e) => setName(e.target.value)} helperText="É com ele que você entra no site." slotProps={{ htmlInput: { maxLength: 24 } }} required />
          <Button type="submit" variant="contained" loading={busy === "name"} disabled={name.trim() === user.username}>Salvar nome</Button>
        </form>
        <form className="panel composer" onSubmit={(e) => { e.preventDefault(); run("pass", async () => { await send("/api/auth/password", "POST", { current, next }); setCurrent(""); setNext(""); }, "Senha trocada. Os outros aparelhos foram desconectados."); }}>
          <h2>Senha</h2>
          <TextField label="Senha atual" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          <TextField label="Senha nova" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} helperText="Pelo menos 8 caracteres" slotProps={{ htmlInput: { minLength: 8 } }} required />
          <Button type="submit" variant="contained" loading={busy === "pass"}>Trocar senha</Button>
        </form>
      </div>
    </div>
  );
}
