"use client";
import { useState } from "react";
import { Alert, Button, TextField } from "@mui/material";
import { send } from "./api";

export default function NewPasswordForm({ username }: { username: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await send("/api/auth/password", "POST", { current, next });
      window.location.assign("/");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <div className="gate-box single">
      <form className="gate-form" onSubmit={submit}>
        <h1>Oi, {username}! Crie sua senha</h1>
        <p className="muted">Você entrou com uma senha provisória. Escolha uma só sua para continuar.</p>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label="Senha provisória" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        <TextField label="Senha nova" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} helperText="Pelo menos 8 caracteres" slotProps={{ htmlInput: { minLength: 8 } }} required />
        <Button type="submit" variant="contained" size="large" loading={busy}>Salvar e entrar</Button>
      </form>
    </div>
  );
}
