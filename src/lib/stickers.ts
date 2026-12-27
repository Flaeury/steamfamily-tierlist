/** Figurinhas do site: o controle da logo em várias situações. O desenho está em components/Sticker.tsx. */
export const STICKERS = [
  { key: "bora", label: "Bora!" },
  { key: "quero", label: "Quero!" },
  { key: "compra", label: "Compra logo" },
  { key: "promo", label: "Promoção!" },
  { key: "caro", label: "Tá caro" },
  { key: "topo", label: "Topo!" },
  { key: "kkk", label: "Kkkkk" },
  { key: "gg", label: "GG" },
  { key: "jatemos", label: "Já temos" },
  { key: "hojenao", label: "Hoje não" },
  { key: "cade", label: "Cadê vocês?" },
  { key: "soumais", label: "Só mais uma" },
] as const;

export type StickerKey = (typeof STICKERS)[number]["key"];
export const isSticker = (key: string): key is StickerKey => STICKERS.some((s) => s.key === key);
export const stickerLabel = (key: string) => STICKERS.find((s) => s.key === key)?.label ?? "";
