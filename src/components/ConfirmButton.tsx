"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, type ButtonProps } from "@mui/material";
import { send } from "./api";
import { useToast } from "./Toast";

interface Props {
  label: string; url: string; method: string; body?: unknown; done: string;
  confirm?: { title: string; text: string };
  color?: ButtonProps["color"]; variant?: ButtonProps["variant"]; fullWidth?: boolean;
}

/** Botão que chama a API, com pergunta antes quando a ação pede. */
export default function ConfirmButton({ label, url, method, body, done, confirm, color, variant, fullWidth }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  async function run() {
    setBusy(true);
    try {
      await send(url, method, body);
      toast(done);
      setOpen(false);
      start(() => router.refresh());
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button color={color} variant={variant} fullWidth={fullWidth} loading={!confirm && (busy || pending)} onClick={() => (confirm ? setOpen(true) : run())}>{label}</Button>
      {confirm && (
        <Dialog open={open} onClose={() => !busy && setOpen(false)}>
          <DialogTitle>{confirm.title}</DialogTitle>
          <DialogContent><DialogContentText>{confirm.text}</DialogContentText></DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)} disabled={busy}>Cancelar</Button>
            <Button color={color} variant="contained" onClick={run} loading={busy}>{label}</Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}
