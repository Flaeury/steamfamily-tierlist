"use client";
import { SITE } from "@/lib/site";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";
import { send } from "./api";
import { useToast } from "./Toast";

/** Admin gera a senha provisória, que aparece só nesta janela. */
export default function ResetPassword({ userId, username }: { userId: string; username: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const router = useRouter();
  const toast = useToast();

  async function generate() {
    setBusy(true);
    try {
      setPassword((await send("/api/admin/password", "POST", { userId })).password);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    const text = `Oi, ${username}! Sua senha provisória do ${SITE}: ${password}\nEntre em ${window.location.origin}/login e crie uma nova. Ela vale por 48 horas.`;
    try {
      await navigator.clipboard.writeText(text);
      toast("Mensagem copiada, é só colar na conversa");
    } catch {
      toast("Não deu para copiar. Segure o dedo na senha para copiar.", "error");
    }
  }
  function close() {
    setOpen(false);
    if (password) router.refresh();
    setPassword("");
  }
  return (
    <>
      <Button onClick={() => setOpen(true)}>Nova senha</Button>
      {/* Com a senha na tela, tocar fora não fecha: ela não aparece de novo. */}
      <Dialog open={open} onClose={() => !busy && !password && close()} fullWidth maxWidth="xs">
        <DialogTitle>{password ? `Senha provisória de ${username}` : `Gerar senha nova para ${username}?`}</DialogTitle>
        <DialogContent>
          {password ? (
            <div className="stack">
              <p className="secret big">{password}</p>
              <p className="muted small">Copie agora, porque ela não aparece de novo. Vale por 48 horas, e {username} cria uma senha própria ao entrar.</p>
            </div>
          ) : (
            <p className="muted">A senha atual para de funcionar, os aparelhos conectados saem e o autenticador é desligado. A senha nova aparece aqui para você mandar por mensagem.</p>
          )}
        </DialogContent>
        <DialogActions>
          {password ? (
            <><Button onClick={close}>Fechar</Button><Button variant="contained" onClick={copy}>Copiar mensagem</Button></>
          ) : (
            <><Button onClick={close} disabled={busy}>Cancelar</Button><Button variant="contained" onClick={generate} loading={busy}>Gerar senha</Button></>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}
