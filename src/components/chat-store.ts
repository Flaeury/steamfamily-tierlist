"use client";
import type { CardData, ChatPage } from "@/lib/types";

/**
 * O que esta aba já sabe do bate-papo. Vive só na memória: some ao sair da conta ou fechar a aba.
 * Serve para a conversa abrir na hora, já com o que chegou enquanto a pessoa estava em outra página.
 */
export const chatStore: { me: string; page: ChatPage | null; draft: string; suggestions: CardData[] | null } = { me: "", page: null, draft: "", suggestions: null };

const KEEP = 50;

export function remember(page: ChatPage) {
  chatStore.page = { version: page.version, more: page.more || page.messages.length > KEEP, messages: page.messages.slice(-KEEP) };
}

const lastAt = (page: ChatPage) => Date.parse(page.messages[page.messages.length - 1]?.createdAt ?? "") || 0;

/** Entre a página que veio do servidor (que o navegador pode ter guardado) e a memória, fica a mais nova. */
export function newest(page: ChatPage) {
  return chatStore.page && lastAt(chatStore.page) > lastAt(page) ? chatStore.page : page;
}

/** Baixa as novidades sem abrir a conversa. Devolve as mensagens mais recentes. */
export async function warmUp() {
  const known = chatStore.page?.version;
  const res = await fetch(`/api/chat${known ? `?versao=${encodeURIComponent(known)}` : ""}`);
  if (!res.ok) throw new Error();
  const data = await res.json();
  if (!data.same) remember(data);
  return chatStore.page?.messages ?? [];
}
