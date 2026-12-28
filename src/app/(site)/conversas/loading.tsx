"use client";
import Chat from "@/components/Chat";
import { chatStore } from "@/components/chat-store";

/** Enquanto a página vem do servidor, mostra a conversa que esta aba já tem na memória. */
export default function Loading() {
  return (
    <>
      <nav className="tabs" aria-hidden style={{ margin: "0 0 12px", padding: 0 }}><a aria-current="page">Bate-papo</a><a>Nos jogos</a></nav>
      {chatStore.page ? <Chat preview first={chatStore.page} me={{ id: chatStore.me, is_admin: false }} stickers={[]} /> : (
        <section className="chat" aria-busy="true" aria-label="Carregando o bate-papo">
          <div className="chat-list"><div className="chat-in">
            {[210, 150, 260, 120].map((w, i) => <div key={w} className={`msg start${i % 2 ? " own" : ""}`}>{i % 2 === 0 && <span className="msg-face" />}<div className="skeleton" style={{ width: w, height: 48, borderRadius: 18 }} /></div>)}
          </div></div>
          <div className="chat-box" style={{ height: 65 }} />
        </section>
      )}
    </>
  );
}
