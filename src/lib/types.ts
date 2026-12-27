// Tipos compartilhados entre servidor e navegador.
export interface Price {
  final: number; // centavos de real
  original: number;
  pct: number;
  endsAt: number | null; // segundos
}

export interface Game {
  appid: number;
  name: string;
  header: string | null;
  library: string | null;
  hero: string | null;
  price: Price | null;
  isFree: boolean;
  comingSoon: boolean;
  releaseAt: number | null;
  review: { pct: number; count: number; label: string } | null;
  tags: number[];
  description: string;
  developers: string[];
  publishers: string[];
  screenshots: string[];
  /** A Steam permite usar este jogo pelo compartilhamento familiar. */
  shareable: boolean;
}

/** Força do voto. -1 é "não quero". */
export type Weight = -1 | 1 | 2 | 3;

export interface Person {
  id: string;
  username: string;
  avatar_url: string | null;
}

/** O que a família já fez com um jogo, do ponto de vista de quem está vendo. */
export interface FamilyInfo {
  myVote: 0 | Weight;
  /** Quantas pessoas querem (quem não quer fica de fora). */
  votes: number;
  owned: boolean;
}

export interface CardData extends FamilyInfo {
  game: Game;
  reason?: string;
  /** Quem tem o jogo na wishlist (só na wishlist compartilhada). */
  wishers?: Person[];
}

export interface StoreOffer {
  shop: string;
  amount: number;
  regular: number;
  pct: number;
  currency: string;
  url: string | null;
}

export interface PriceReport {
  /** Lojas que vendem em real (IsThereAnyDeal). */
  offers: StoreOffer[];
  /** Menor preço oficial em real, com link (GG.deals). */
  best: { amount: number | null; low: number | null; currency: string; url: string } | null;
  /** Menor preço histórico no IsThereAnyDeal. */
  low: { amount: number; currency: string } | null;
  /** Referência em dólar (CheapShark). */
  usd: StoreOffer[];
}

export interface ChatMessage {
  id: string;
  userId: string;
  author: Person | null;
  body: string;
  /** Figurinha do site (chave) ou enviada pela família (endereço). */
  sticker: string | null;
  stickerUrl: string | null;
  appid: number | null;
  gameName: string | null;
  card: CardData | null;
  reply: { id: string; name: string; text: string } | null;
  createdAt: string;
}

export interface ChatPage { version: string; more: boolean; messages: ChatMessage[] }

export interface Sticker { id: string; url: string; user_id: string }
