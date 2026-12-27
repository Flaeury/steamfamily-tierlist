import "server-only";
import { isSticker, stickerLabel } from "./stickers";
import { db, must } from "./db";
import { canOpen, family, toCard, type Family } from "./family";
import { ApiError } from "./http";
import { getChecked } from "./steam";
import type { ChatMessage, ChatPage, Sticker } from "./types";

interface Row { id: string; user_id: string; reply_to: string | null; body: string; sticker: string | null; sticker_url: string | null; appid: number | null; created_at: string }

const PAGE = 50;

/** Muda quando chega ou some uma mensagem; é o que o navegador compara antes de baixar tudo de novo. */
export async function chatVersion() {
  const { data, count, error } = await db().from("chat_messages").select("id, user_id, created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(1);
  must({ data, error });
  const last = (data?.[0] ?? null) as { id: string; user_id: string; created_at: string } | null;
  return { version: `${count ?? 0}:${last?.id ?? ""}`, last };
}

const summary = (r: Row, f: Family, names: Map<number, string>) =>
  r.body || (r.appid ? names.get(r.appid) ?? "Um jogo" : r.sticker ? `Figurinha: ${stickerLabel(r.sticker)}` : "Figurinha");

async function complete(rows: Row[], userId: string): Promise<ChatMessage[]> {
  const f = await family();
  const missing = [...new Set(rows.flatMap((r) => (r.reply_to && !rows.some((x) => x.id === r.reply_to) ? [r.reply_to] : [])))];
  const quoted = missing.length ? (must(await db().from("chat_messages").select("*").in("id", missing)) as Row[]) : [];
  const all = new Map([...rows, ...quoted].map((r) => [r.id, r]));
  const appids = [...new Set([...all.values()].flatMap((r) => (r.appid ? [r.appid] : [])))];
  const checked = appids.length ? await getChecked(appids).catch(() => null) : null;
  const names = new Map(appids.map((id) => [id, checked?.get(id)?.game.name ?? f.games.get(id)?.name ?? "Jogo"]));
  return rows.map((r) => {
    const item = r.appid ? checked?.get(r.appid) : undefined;
    const quote = r.reply_to ? all.get(r.reply_to) : undefined;
    return {
      id: r.id, body: r.body, sticker: r.sticker, stickerUrl: r.sticker_url, createdAt: r.created_at, userId: r.user_id,
      author: f.members.get(r.user_id) ?? null,
      appid: r.appid,
      gameName: r.appid ? names.get(r.appid)! : null,
      card: item && (canOpen(f, item) || (f.owned.has(item.game.appid) && !f.blocked.has(item.game.appid))) ? toCard(f, userId, item.game) : null,
      reply: quote ? { id: quote.id, name: f.members.get(quote.user_id)?.username ?? "Ex-membro", text: summary(quote, f, names).slice(0, 140) } : null,
    };
  });
}

/** Mensagens da mais antiga para a mais nova. "before" busca as anteriores a uma data. */
export async function chatPage(userId: string, before?: string, size = PAGE): Promise<ChatPage> {
  const { version } = await chatVersion();
  let query = db().from("chat_messages").select("*").order("created_at", { ascending: false }).limit(size + 1);
  if (before) query = query.lt("created_at", before);
  const rows = must(await query) as Row[];
  return { version, more: rows.length > size, messages: await complete(rows.slice(0, size).reverse(), userId) };
}

export async function addMessage(userId: string, m: { body: string; sticker: string | null; stickerId: string | null; appid: number | null; replyTo: string | null }) {
  if (m.sticker && !isSticker(m.sticker)) throw new ApiError(400, "Figurinha desconhecida");
  let sticker_url: string | null = null;
  if (m.stickerId) {
    // O endereço vem do banco, nunca do navegador.
    const row = must(await db().from("chat_stickers").select("url").eq("id", m.stickerId).maybeSingle()) as { url: string } | null;
    if (!row) throw new ApiError(404, "Essa figurinha não existe mais");
    sticker_url = row.url;
  }
  if (!m.body && !m.sticker && !sticker_url && !m.appid) throw new ApiError(400, "Escreva alguma coisa");
  let reply_to: string | null = null;
  if (m.replyTo) reply_to = (must(await db().from("chat_messages").select("id").eq("id", m.replyTo).maybeSingle()) as { id: string } | null)?.id ?? null;
  const row = must(await db().from("chat_messages").insert({ user_id: userId, body: m.body, sticker: m.sticker, sticker_url, appid: m.appid, reply_to }).select("*").single()) as Row;
  return (await complete([row], userId))[0];
}

export async function familyStickers(): Promise<Sticker[]> {
  return must(await db().from("chat_stickers").select("id, url, user_id").eq("hidden", false).order("created_at", { ascending: false }).limit(120)) as Sticker[];
}
