"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, TextField } from "@mui/material";
import { dateTime } from "@/lib/format";
import type { Post } from "@/lib/forum";
import { send } from "./api";
import Face from "./Face";
import { useToast } from "./Toast";

interface ComposerProps { label: string; button: string; initial?: string; autoFocus?: boolean; onSend: (body: string) => Promise<void>; onCancel?: () => void }

function Composer({ label, button, initial = "", autoFocus, onSend, onCancel }: ComposerProps) {
  const [body, setBody] = useState(initial);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      await onSend(body);
      setBody("");
    } catch (err) {
      toast((err as Error).message, "error"); // o texto continua na caixa
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="composer" onSubmit={submit}>
      <TextField label={label} multiline minRows={2} maxRows={12} autoFocus={autoFocus} value={body} onChange={(e) => setBody(e.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }} />
      <div className="hero-row">
        <Button type="submit" variant="contained" loading={busy} disabled={!body.trim()}>{button}</Button>
        {onCancel && <Button onClick={onCancel}>Cancelar</Button>}
      </div>
    </form>
  );
}

export default function Thread({ appid, posts, me }: { appid: number; posts: Post[]; me: { id: string; is_admin: boolean } }) {
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const router = useRouter();
  const toast = useToast();
  const roots = posts.filter((p) => !p.parent_id).reverse(); // conversa mais nova primeiro

  const create = async (body: string, parent_id?: string) => {
    await send(`/api/games/${appid}/posts`, "POST", { body, parent_id });
    setReplyTo(null);
    router.refresh();
  };
  const edit = async (id: string, body: string) => {
    await send(`/api/posts/${id}`, "PATCH", { body });
    setEditing(null);
    router.refresh();
  };
  async function remove(id: string) {
    if (removing !== id) return setRemoving(id); // o segundo toque confirma
    setRemoving(null);
    try {
      await send(`/api/posts/${id}`, "DELETE");
      toast("Mensagem apagada");
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  const render = (p: Post, root: string) => (
    <>
      <div className="item-head">
        <Face person={p.author} /><b>{p.author?.username ?? "Ex-membro"}</b>
        <time dateTime={p.created_at}>{dateTime(p.created_at)}{p.edited_at && " (editada)"}</time>
      </div>
      {editing === p.id ? (
        <Composer label="Editar mensagem" button="Salvar" initial={p.body} autoFocus onSend={(b) => edit(p.id, b)} onCancel={() => setEditing(null)} />
      ) : (
        <>
          <p className="body-text">{p.body}</p>
          <div className="links">
            <button type="button" onClick={() => setReplyTo(replyTo === root ? null : root)}>Responder</button>
            {p.user_id === me.id && <button type="button" onClick={() => setEditing(p.id)}>Editar</button>}
            {(p.user_id === me.id || me.is_admin) && (
              <button type="button" onClick={() => remove(p.id)} onBlur={() => setRemoving(null)}>{removing === p.id ? "Apagar mesmo?" : "Apagar"}</button>
            )}
          </div>
        </>
      )}
    </>
  );

  return (
    <div className="stack">
      <div className="panel"><Composer label="Escreva para a família" button="Publicar" onSend={(b) => create(b)} /></div>
      {roots.length === 0 && <p className="muted">Ninguém falou deste jogo ainda. Comece a conversa.</p>}
      {roots.map((p) => {
        const replies = posts.filter((r) => r.parent_id === p.id);
        return (
          <div key={p.id} className="item">
            {render(p, p.id)}
            {(replies.length > 0 || replyTo === p.id) && (
              <div className="replies">
                {replies.map((r) => <div key={r.id} className="reply">{render(r, p.id)}</div>)}
                {replyTo === p.id && <Composer label="Sua resposta" button="Responder" autoFocus onSend={(b) => create(b, p.id)} onCancel={() => setReplyTo(null)} />}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
