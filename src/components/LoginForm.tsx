"use client";
import { useState } from "react";
import Link from "next/link";
import { Alert, Button, TextField } from "@mui/material";
import { send } from "./api";
import { Logo } from "./Header";

export default function LoginForm({ next }: { next: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await send("/api/auth/login", "POST", { username, password });
      window.location.assign(next);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <div className="gate-box single">
      <form className="gate-form" onSubmit={submit}>
        <Logo />
        <h1>Tier List da Família</h1>
        <p className="muted">Entre para votar nos próximos jogos.</p>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label="Usuário" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        <TextField label="Senha" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" variant="contained" size="large" loading={busy}>Entrar</Button>
        <p>Ainda não tem conta? <Link href="/register" style={{ color: "var(--blue)" }}>Pedir acesso</Link></p>
      </form>
    </div>
  );
}
