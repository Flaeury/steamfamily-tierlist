"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@mui/material";
import AddPhotoIcon from "@mui/icons-material/AddPhotoAlternateRounded";
import CloseIcon from "@mui/icons-material/CloseRounded";
import DeleteIcon from "@mui/icons-material/DeleteOutlineRounded";
import DownIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import FaceIcon from "@mui/icons-material/EmojiEmotionsRounded";
import GameIcon from "@mui/icons-material/SportsEsportsRounded";
import ReplyIcon from "@mui/icons-material/ReplyRounded";
import SendIcon from "@mui/icons-material/SendRounded";
import { chatDay, chatTime } from "@/lib/format";
import { isSticker, stickerLabel, STICKERS } from "@/lib/stickers";
import type { CardData, ChatMessage, ChatPage, Sticker as FamilySticker } from "@/lib/types";
import { send } from "./api";
import { chatStore, newest, remember } from "./chat-store";
import Art from "./Art";
import Face from "./Face";
import GamePicker from "./GamePicker";
import PriceTag from "./PriceTag";
import Sticker from "./Sticker";
import { useToast } from "./Toast";
import VoteButton from "./VoteButton";

const COLORS = ["#7fd0ff", "#ff9ecb", "#7bd88f", "#ffb86b", "#c7a6ff", "#ffe066", "#5fd0c5", "#ff9a8f"];
const colorOf = (id: string) => COLORS[[...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length];

/** Guarda até onde a pessoa leu, para o aviso no menu. */
function markSeen(at: string) {
  try { localStorage.setItem("chat-visto", at); } catch {}
  window.dispatchEvent(new Event("chat-visto"));
}

/** Endereços viram links; o resto continua texto puro. */
function Text({ body }: { body: string }) {
  return <p className="msg-text">{body.split(/(https?:\/\/[^\s<>"]+)/g).map((part, i) => (i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow">{part}</a> : part))}</p>;
}

/** Encolhe para 384px mantendo a transparência. */
async function toSticker(file: File): Promise<Blob> {
  const img = await createImageBitmap(file).catch(() => { throw new Error("Não consegui abrir essa imagem. Tente JPG ou PNG."); });
  const scale = Math.min(1, 384 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  // Onde não há WebP o navegador devolve PNG, que também serve.
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.85));
  if (!blob) throw new Error("Não consegui preparar essa imagem.");
  return blob;
}

interface Props { first: ChatPage; me: { id: string; is_admin: boolean }; stickers: FamilySticker[]; /** Só para mostrar enquanto a página de verdade chega. */ preview?: boolean }

export default function Chat({ first, me, stickers, preview = false }: Props) {
  const [initial] = useState(() => newest(first));
  const [messages, setMessages] = useState(initial.messages);
  const [more, setMore] = useState(initial.more);
  const [text, setText] = useState("");
  // O rascunho volta quando a pessoa sai e entra de novo.
  useEffect(() => { if (chatStore.draft) setText(chatStore.draft); }, []);
  const [reply, setReply] = useState<ChatMessage | null>(null);
  const [game, setGame] = useState<CardData | null>(null);
  const [panel, setPanel] = useState<"figurinhas" | "jogos" | null>(null);
  const [mine, setMine] = useState(stickers);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [below, setBelow] = useState(false);
  const [offline, setOffline] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const version = useRef(initial.version);
  const changes = useRef(0); // conta o que a própria pessoa mandou ou apagou
  const pinned = useRef(true); // está no fim da conversa?
  const keep = useRef<number | null>(null); // altura antes de carregar as antigas
  const toast = useToast();

  const merge = useCallback((page: ChatPage) => {
    version.current = page.version;
    setMessages((prev) => {
      const oldest = page.messages[0]?.createdAt;
      const older = page.more && oldest ? prev.filter((m) => m.createdAt < oldest) : [];
      return [...older, ...page.messages];
    });
  }, []);

  const refresh = useCallback(async () => {
    const before = changes.current;
    const res = await fetch(`/api/chat?versao=${encodeURIComponent(version.current)}`);
    if (res.status === 401) return window.location.assign("/login?sair=1");
    if (!res.ok) throw new Error();
    const data = await res.json();
    // Mandou ou apagou algo enquanto a resposta vinha? Ela já nasceu velha: a próxima traz tudo.
    if (data.same || before !== changes.current) return false;
    merge(data);
    return true;
  }, [merge]);

  // Procura mensagens novas: a cada 4 s com a aba aberta, mais devagar quando a conversa esfria.
  useEffect(() => {
    if (preview) return;
    let timer: ReturnType<typeof setTimeout>;
    let quiet = 0;
    let alive = true;
    const loop = async () => {
      if (!document.hidden) {
        try {
          quiet = (await refresh()) ? 0 : quiet + 1;
          if (alive) setOffline(false);
        } catch {
          quiet += 1;
          if (alive) setOffline(true);
        }
      }
      if (alive) timer = setTimeout(loop, quiet > 45 ? 15_000 : 4_000);
    };
    loop(); // ao entrar, confere na hora
    const wake = () => { if (!document.hidden) { quiet = 0; clearTimeout(timer); loop(); } };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("pageshow", wake); // voltou pelo botão do navegador
    return () => { alive = false; clearTimeout(timer); document.removeEventListener("visibilitychange", wake); window.removeEventListener("pageshow", wake); };
  }, [refresh, preview]);
  useEffect(() => { if (!preview) remember({ version: version.current, more, messages }); }, [messages, more, preview]);

  const last = messages[messages.length - 1];
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    if (keep.current !== null) {
      el.scrollTop += el.scrollHeight - keep.current; // não pula ao carregar as antigas
      keep.current = null;
    } else if (pinned.current) el.scrollTop = el.scrollHeight;
    else setBelow(true);
  }, [messages]);
  useEffect(() => { if (last) markSeen(last.createdAt); }, [last]);
  // As imagens e o teclado mudam a altura depois; quem está no fim continua no fim.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const stay = () => { if (pinned.current) el.scrollTop = el.scrollHeight; };
    const watch = new ResizeObserver(stay);
    watch.observe(el);
    if (el.firstElementChild) watch.observe(el.firstElementChild);
    return () => watch.disconnect();
  }, []);

  function onScroll() {
    const el = list.current!;
    pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (pinned.current) setBelow(false);
  }
  const toEnd = () => { pinned.current = true; list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); };

  async function loadOlder() {
    setBusy(true);
    try {
      const page: ChatPage = await send(`/api/chat?antes=${encodeURIComponent(messages[0].createdAt)}`, "GET");
      keep.current = list.current?.scrollHeight ?? null;
      setMessages((prev) => [...page.messages, ...prev]);
      setMore(page.more);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function post(content: { body?: string; sticker?: string; stickerId?: string; appid?: number }) {
    setBusy(true);
    try {
      const { message } = await send("/api/chat", "POST", { ...content, replyTo: reply?.id });
      changes.current += 1;
      pinned.current = true;
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
      setReply(null);
      return true;
    } catch (err) {
      toast((err as Error).message, "error"); // o texto continua na caixa
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if (preview || busy || (!body && !game)) return;
    if (await post({ body, appid: game?.game.appid })) {
      setText("");
      chatStore.draft = "";
      setGame(null);
      setPanel(null);
    }
    input.current?.focus();
  }

  async function sendSticker(content: { sticker?: string; stickerId?: string }) {
    if (!busy && (await post(content))) setPanel(null);
  }

  async function upload(file: File) {
    setBusy(true);
    try {
      const form = new FormData();
      const blob = await toSticker(file);
      form.append("sticker", blob, "figurinha");
      const { sticker } = await send("/api/chat/stickers", "POST", form);
      setMine((prev) => [sticker, ...prev]);
      toast("Figurinha criada. Toque nela para mandar.");
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (removing !== id) return setRemoving(id); // o segundo toque confirma
    setRemoving(null);
    try {
      await send(`/api/chat/${id}`, "DELETE");
      changes.current += 1;
      setMessages((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  async function dropSticker(id: string) {
    try {
      await send("/api/chat/stickers", "DELETE", { id });
      setMine((prev) => prev.filter((s) => s.id !== id));
      toast("Figurinha retirada do painel");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  function jump(id: string) {
    const el = document.getElementById(`m-${id}`);
    if (!el) return toast("Essa mensagem está mais para cima. Carregue as anteriores.");
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.classList.add("flash");
    setTimeout(() => el.classList.remove("flash"), 1400);
  }

  const answer = (m: ChatMessage) => { setReply(m); setOpen(null); input.current?.focus(); };
  const label = (m: ChatMessage) => m.body || m.gameName || (m.sticker ? `Figurinha: ${stickerLabel(m.sticker)}` : "Figurinha");

  return (
    // Tocar num botão não tira o foco da caixa: senão o teclado fecha, a tela muda de altura e o toque se perde.
    <section className="chat" aria-label="Bate-papo da família" onMouseDown={(e) => { if ((e.target as HTMLElement).closest("button")) e.preventDefault(); }}>
      <div className="chat-list" ref={list} onScroll={onScroll}>
        <div className="chat-in" role="log" aria-live="polite">
          {more && <div className="more" style={{ margin: "0 0 12px" }}><Button size="small" onClick={loadOlder} loading={busy}>Mensagens anteriores</Button></div>}
          {!messages.length && <div className="chat-empty"><Sticker name="cade" /><b>Ninguém falou nada ainda</b><p className="muted">Mande um oi, uma figurinha ou um jogo.</p></div>}
          {messages.map((m, i) => {
            const prev = messages[i - 1];
            const day = chatDay(m.createdAt);
            const newDay = !prev || chatDay(prev.createdAt) !== day;
            const start = newDay || prev.userId !== m.userId || Date.parse(m.createdAt) - Date.parse(prev.createdAt) > 5 * 60_000;
            const own = m.userId === me.id;
            const bare = !m.body && !m.appid; // só figurinha: sem balão
            return (
              <div key={m.id}>
                {newDay && <div className="day"><span suppressHydrationWarning>{day}</span></div>}
                <div id={`m-${m.id}`} className={`msg${own ? " own" : ""}${start ? " start" : ""}${bare ? " bare" : ""}${m.appid ? " game" : ""}`} data-open={open === m.id || undefined}>
                  {!own && <span className="msg-face">{start && (m.author ? <Link href={`/pessoa/${m.author.id}`} aria-label={`Perfil de ${m.author.username}`}><Face person={m.author} /></Link> : <Face person={null} />)}</span>}
                  <div className="bubble" onClick={(e) => { if (!(e.target as HTMLElement).closest("a, button")) { setOpen(open === m.id ? null : m.id); setRemoving(null); } }}>
                    {!own && start && <b className="msg-name" style={{ color: colorOf(m.userId) }}>{m.author?.username ?? "Ex-membro"}</b>}
                    {m.reply && <button type="button" className="quote" onClick={() => jump(m.reply!.id)}><b>{m.reply.name}</b><span>{m.reply.text}</span></button>}
                    {m.sticker && isSticker(m.sticker) && <Sticker name={m.sticker} />}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {m.stickerUrl && <img className="sticker" src={m.stickerUrl} alt="Figurinha" />}
                    {m.appid && (
                      <div className="msg-game">
                        <Link href={`/jogo/${m.appid}`}><Art srcs={[m.card?.game.header]} name={m.gameName ?? "Jogo"} /><b>{m.gameName}</b></Link>
                        {m.card && <div className="msg-game-foot"><PriceTag game={m.card.game} />{(!m.card.game.isFree || m.card.owned) && <VoteButton appid={m.appid} name={m.gameName ?? "Jogo"} myVote={m.card.myVote} owned={m.card.owned} />}</div>}
                      </div>
                    )}
                    {m.body && <Text body={m.body} />}
                    <time dateTime={m.createdAt}>{chatTime(m.createdAt)}</time>
                  </div>
                  <div className="msg-do">
                    <button type="button" onClick={() => answer(m)} aria-label="Responder" title="Responder"><ReplyIcon /></button>
                    {(own || me.is_admin) && <button type="button" className={removing === m.id ? "sure" : undefined} onClick={() => remove(m.id)} onBlur={() => setRemoving(null)} aria-label={removing === m.id ? "Apagar mesmo?" : "Apagar"} title="Apagar">{removing === m.id ? "Apagar?" : <DeleteIcon />}</button>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {below && <button type="button" className="chat-new" onClick={toEnd}><DownIcon /> Mensagens novas</button>}
      {offline && <p className="chat-off" role="status">Sem conexão. Tentando de novo…</p>}
      {panel === "figurinhas" && (
        <div className="chat-panel">
          <div className="sticker-grid">
            <label className="sticker-add">
              <AddPhotoIcon /><span>Criar</span>
              <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} />
            </label>
            {mine.map((s) => (
              <span key={s.id} className="sticker-own">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <button type="button" disabled={busy} onClick={() => sendSticker({ stickerId: s.id })} aria-label="Mandar figurinha da família"><img src={s.url} alt="" loading="lazy" /></button>
                {(s.user_id === me.id || me.is_admin) && <button type="button" className="sticker-x" onClick={() => dropSticker(s.id)} aria-label="Tirar esta figurinha do painel"><CloseIcon /></button>}
              </span>
            ))}
            {STICKERS.map((s) => <button key={s.key} type="button" disabled={busy} onClick={() => sendSticker({ sticker: s.key })} aria-label={`Mandar figurinha: ${s.label}`}><Sticker name={s.key} /></button>)}
          </div>
        </div>
      )}
      {panel === "jogos" && <div className="chat-panel"><GamePicker onPick={(c) => { setGame(c); setPanel(null); input.current?.focus(); }} /></div>}
      <form className="chat-box" onSubmit={submit}>
        {reply && <div className="chat-with"><ReplyIcon /><div><b>{reply.author?.username ?? "Ex-membro"}</b><span>{label(reply)}</span></div><button type="button" onClick={() => setReply(null)} aria-label="Cancelar resposta"><CloseIcon /></button></div>}
        {game && <div className="chat-with"><Art srcs={[game.game.header]} name={game.game.name} /><div><b>{game.game.name}</b><span>Escreva algo junto, se quiser</span></div><button type="button" onClick={() => setGame(null)} aria-label="Tirar o jogo"><CloseIcon /></button></div>}
        <div className="chat-row">
          <button type="button" className="round" data-c="figurinha" aria-pressed={panel === "figurinhas"} onClick={() => setPanel(panel === "figurinhas" ? null : "figurinhas")} aria-label="Figurinhas" title="Figurinhas"><FaceIcon /></button>
          <button type="button" className="round" data-c="jogo" aria-pressed={panel === "jogos"} onClick={() => setPanel(panel === "jogos" ? null : "jogos")} aria-label="Mandar um jogo" title="Mandar um jogo"><GameIcon /></button>
          <textarea ref={input} rows={1} readOnly={preview} value={text} maxLength={2000} placeholder="Mensagem" aria-label="Mensagem"
            onChange={(e) => { setText(e.target.value); chatStore.draft = e.target.value; }}
            onKeyDown={(e) => {
              // No computador, Enter manda. No celular o Enter do teclado pula linha.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); submit(); }
            }} />
          <button type="submit" className="round send" disabled={busy || (!text.trim() && !game)} aria-label="Enviar"><SendIcon /></button>
        </div>
      </form>
    </section>
  );
}
