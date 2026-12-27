// Abas e gêneros do Explorar. Os números são as tags oficiais da Steam.
export const TABS = [
  { key: "voce", label: "Para você" },
  { key: "alta", label: "Em alta" },
  { key: "wishlist", label: "Wishlist compartilhada" },
  { key: "promocoes", label: "Promoções" },
  { key: "lancamentos", label: "Lançamentos" },
  { key: "breve", label: "Em breve" },
] as const;

export const GENRES = [
  { key: "coop", label: "Cooperativo", tag: 1685, color: "#7bd88f" },
  { key: "acao", label: "Ação", tag: 19, color: "#ff7a59" },
  { key: "aventura", label: "Aventura", tag: 21, color: "#f2b34c" },
  { key: "rpg", label: "RPG", tag: 122, color: "#b48cff" },
  { key: "terror", label: "Terror", tag: 1667, color: "#e0475b" },
  { key: "sobrevivencia", label: "Sobrevivência", tag: 1662, color: "#9ab85a" },
  { key: "estrategia", label: "Estratégia", tag: 9, color: "#4fb6e8" },
  { key: "simulacao", label: "Simulação", tag: 599, color: "#5fd0c5" },
  { key: "corrida", label: "Corrida", tag: 699, color: "#ffd84d" },
  { key: "esportes", label: "Esportes", tag: 701, color: "#6fdc6f" },
  { key: "plataforma", label: "Plataforma", tag: 1625, color: "#ff9ecb" },
  { key: "puzzle", label: "Quebra-cabeça", tag: 1664, color: "#8fa8ff" },
  { key: "soulslike", label: "Soulslike", tag: 29482, color: "#c9a26b" },
  { key: "roguelike", label: "Roguelike", tag: 1716, color: "#d98cff" },
  { key: "luta", label: "Luta", tag: 1743, color: "#ff5f8a" },
  { key: "relaxante", label: "Relaxante", tag: 1654, color: "#a5e3c0" },
  { key: "mundo-aberto", label: "Mundo aberto", tag: 1695, color: "#66c0f4" },
  { key: "tiro", label: "Tiro", tag: 1774, color: "#ff925c" },
] as const;

export const VOTES = [
  { weight: 3, label: "Quero muito", hint: "vale 3" },
  { weight: 2, label: "Quero", hint: "vale 2" },
  { weight: 1, label: "Talvez", hint: "vale 1" },
  { weight: -1, label: "Não quero", hint: "tira 1" },
] as const;

export const voteLabel = (w: number) => VOTES.find((v) => v.weight === w)?.label ?? "";
