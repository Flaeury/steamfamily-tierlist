"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from "@mui/material";
import ForwardIcon from "@mui/icons-material/ReplyRounded";
import { send } from "./api";
import { useToast } from "./Toast";

/** Encaminha o jogo para o bate-papo da família. */
export default function ShareGame({ appid, name }: { appid: number; name: string }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await send("/api/chat", "POST", { appid, body });
      toast(`${name} foi para o bate-papo`);
      router.push("/conversas");
    } catch (err) {
      toast((err as Error).message, "error");
      setBusy(false);
    }
  }
  return (
    <>
      <Button fullWidth variant="outlined" startIcon={<ForwardIcon sx={{ transform: "scaleX(-1)" }} />} onClick={() => setOpen(true)}>Mandar no bate-papo</Button>
      <Dialog open={open} onClose={() => !busy && setOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={submit}>
          <DialogTitle>Mandar {name} para a família</DialogTitle>
          <DialogContent><TextField autoFocus fullWidth multiline maxRows={5} margin="dense" label="Recado (opcional)" value={body} onChange={(e) => setBody(e.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }} /></DialogContent>
          <DialogActions><Button onClick={() => setOpen(false)} disabled={busy}>Cancelar</Button><Button type="submit" variant="contained" loading={busy}>Mandar</Button></DialogActions>
        </form>
      </Dialog>
    </>
  );
}
