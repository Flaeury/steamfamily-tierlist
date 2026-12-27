"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, TextField } from "@mui/material";
import { send } from "./api";
import { codeProps } from "./ResetForm";
import { useToast } from "./Toast";

interface Setup { secret: string; uri: string; qr: string }

export default function Authenticator({ enabled }: { enabled: boolean }) {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<Setup | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function run(e: React.FormEvent, job: () => Promise<void>) {
    e.preventDefault();
    setBusy(true);
    try {
      await job();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  if (setup) {
    return (
      <form className="panel composer" onSubmit={(e) => run(e, async () => {
        await send("/api/auth/totp", "PUT", { code });
        setSetup(null); setCode("");
        toast("Autenticador ativado");
        router.refresh();
      })}>
        <h2>Ligue o aplicativo</h2>
        <p>No celular, toque no botão para abrir seu aplicativo de códigos. No computador, aponte o aplicativo para o QR code.</p>
        <Button component="a" href={setup.uri} variant="outlined">Abrir no aplicativo</Button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={setup.qr} alt="QR code para o aplicativo autenticador" width={200} height={200} style={{ borderRadius: 16, maxWidth: "100%" }} />
        <details><summary className="tap">Prefiro digitar a chave</summary><p className="secret">{setup.secret.match(/.{4}/g)!.join(" ")}</p></details>
        <TextField label="Código que apareceu" value={code} onChange={(e) => setCode(e.target.value)} slotProps={{ htmlInput: codeProps }} required />
        <div className="hero-row">
          <Button type="submit" variant="contained" loading={busy}>Confirmar</Button>
          <Button onClick={() => setSetup(null)}>Cancelar</Button>
        </div>
      </form>
    );
  }

  return (
    <form className="panel composer" onSubmit={(e) => run(e, async () => {
      if (enabled) {
        await send("/api/auth/totp", "DELETE", { password });
        toast("Autenticador desligado");
        router.refresh();
      } else {
        setSetup(await send("/api/auth/totp", "POST", { password }));
      }
      setPassword("");
    })}>
      <h2>Autenticador {enabled && <span className="tag-on">Ativado</span>}</h2>
      <p>{enabled
        ? "Ao entrar, o site pede o código do aplicativo. Se esquecer a senha, você cria outra sozinho com ele."
        : "Um aplicativo como Google Authenticator, Microsoft Authenticator ou o Senhas do iPhone gera um código de 6 dígitos. Com ele ligado, o site pede o código ao entrar, e você consegue trocar a senha sozinho se esquecer."}</p>
      <TextField label="Sua senha atual" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <Button type="submit" variant={enabled ? "text" : "contained"} color={enabled ? "error" : "primary"} loading={busy}>{enabled ? "Desligar autenticador" : "Ativar autenticador"}</Button>
    </form>
  );
}
