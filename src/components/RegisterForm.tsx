"use client";
import { useState } from "react";
import Link from "next/link";
import { Alert, Button, TextField } from "@mui/material";
import { send } from "./api";

const STEPS = [
  { c: "#66c0f4", title: "Você se cadastra", text: "Escolha um nome que a família reconheça e uma senha." },
  { c: "#f2b34c", title: "A admin aprova", text: "O site é fechado: cada pessoa é liberada uma por uma. Avise que você pediu acesso." },
  { c: "#7bd88f", title: "Você entra e vota", text: "Depois do sim, é só entrar com o mesmo nome e senha." },
];

export default function RegisterForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await send("/api/auth/register", "POST", { username, password });
      setDone(username.trim());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="gate-box">
      <div className="gate-info">
        <h2>Como funciona o cadastro</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.title}><span style={{ "--c": s.c } as React.CSSProperties}>{i + 1}</span><div><b>{s.title}</b>{s.text}</div></li>
          ))}
        </ol>
      </div>
      {done ? (
        <div className="gate-form" role="status">
          <h1>Pedido enviado, {done}!</h1>
          <p>Agora falta a admin aprovar. Mande uma mensagem avisando, e tente entrar depois que ela confirmar.</p>
          <Button component={Link} href="/login" variant="contained">Ir para o login</Button>
        </div>
      ) : (
        <form className="gate-form" onSubmit={submit}>
          <h1>Pedir acesso</h1>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Usuário" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} helperText="De 3 a 24 caracteres" slotProps={{ htmlInput: { minLength: 3, maxLength: 24 } }} required />
          <TextField label="Senha" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} helperText="Pelo menos 8 caracteres. Não use a senha da sua Steam." slotProps={{ htmlInput: { minLength: 8 } }} required />
          <Button type="submit" variant="contained" size="large" loading={busy}>Enviar pedido</Button>
          <p>Já foi aprovado? <Link href="/login" style={{ color: "var(--blue)" }}>Entrar</Link></p>
        </form>
      )}
    </div>
  );
}
