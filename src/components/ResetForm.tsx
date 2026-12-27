"use client";
import { useState } from "react";
import Link from "next/link";
import { Alert, Button, TextField } from "@mui/material";
import { send } from "./api";

export const codeProps = { inputMode: "numeric", autoComplete: "one-time-code", maxLength: 7, pattern: "[0-9 ]*" } as const;

export default function ResetForm() {
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await send("/api/auth/reset", "POST", { username, code, password });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="gate-box">
      <div className="gate-info">
        <h2>Dois jeitos de voltar</h2>
        <ol className="steps">
          <li><span style={{ "--c": "#66c0f4" } as React.CSSProperties}>1</span><div><b>Com o autenticador</b>Se você ativou no seu perfil, use o código de 6 dígitos do aplicativo e crie a senha nova aqui mesmo.</div></li>
          <li><span style={{ "--c": "#f2b34c" } as React.CSSProperties}>2</span><div><b>Sem o autenticador</b>Peça para a admin. Ela gera uma senha provisória e manda para você por mensagem.</div></li>
        </ol>
      </div>
      {done ? (
        <div className="gate-form" role="status">
          <h1>Senha trocada!</h1>
          <p>Os aparelhos que estavam conectados saíram da conta. Entre com a senha nova.</p>
          <Button component={Link} href="/login" variant="contained">Ir para o login</Button>
        </div>
      ) : (
        <form className="gate-form" onSubmit={submit}>
          <h1>Criar senha nova</h1>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Usuário" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
          <TextField label="Código do autenticador" value={code} onChange={(e) => setCode(e.target.value)} helperText="Os 6 números que aparecem no aplicativo" slotProps={{ htmlInput: codeProps }} required />
          <TextField label="Senha nova" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} helperText="Pelo menos 8 caracteres" slotProps={{ htmlInput: { minLength: 8 } }} required />
          <Button type="submit" variant="contained" size="large" loading={busy}>Trocar senha</Button>
          <p><Link className="tap" href="/login">Voltar para o login</Link></p>
        </form>
      )}
    </div>
  );
}
