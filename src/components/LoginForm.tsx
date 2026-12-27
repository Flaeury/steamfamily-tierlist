"use client";
import { useState } from "react";
import Link from "next/link";
import { Alert, Button, TextField } from "@mui/material";
import { send } from "./api";
import { SITE } from "@/lib/site";
import { Logo } from "./Header";
import { codeProps } from "./ResetForm";

export default function LoginForm({ next }: { next: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [askCode, setAskCode] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await send("/api/auth/login", "POST", { username, password, ...(askCode ? { code } : {}) });
      if (data.needsCode) {
        setAskCode(true);
        setBusy(false);
        return;
      }
      window.location.assign(next);
    } catch (err) {
      setError((err as Error).message);
      setCode("");
      setBusy(false);
    }
  }
  return (
    <div className="gate-box single">
      <form className="gate-form" onSubmit={submit}>
        <Logo />
        <h1>{askCode ? "Código do autenticador" : SITE}</h1>
        <p className="muted">{askCode ? `Abra o aplicativo e digite os 6 números de ${SITE}.` : "Entre para votar nos próximos jogos."}</p>
        {error && <Alert severity="error">{error}</Alert>}
        {askCode ? (
          <TextField key="code" label="Código de 6 dígitos" autoFocus value={code} onChange={(e) => setCode(e.target.value)} slotProps={{ htmlInput: codeProps }} required />
        ) : (
          <>
            <TextField label="Usuário" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
            <TextField label="Senha" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </>
        )}
        <Button type="submit" variant="contained" size="large" loading={busy}>Entrar</Button>
        {askCode ? (
          <p className="small muted">Perdeu o aplicativo? Peça uma senha nova para a admin.</p>
        ) : (
          <div className="gate-links">
            <Link className="tap" href="/esqueci">Esqueci a senha</Link>
            <Link className="tap" href="/register">Pedir acesso</Link>
          </div>
        )}
      </form>
    </div>
  );
}
