/**
 * O que pode aparecer no site. Usa a classificação da própria Steam em vez de
 * só procurar palavras no nome, que deixava passar muita coisa e ainda escondia
 * jogos normais ("Demon's Souls" contém "demo").
 */
export interface Filterable {
  type?: number;
  name?: string;
  content_descriptorids?: number[];
  tags?: { tagid: number; weight: number }[];
}

const TYPE_GAME = 0; // 1 demo, 4 DLC, 11 trilha sonora...
const ADULT_ONLY = [3, 4]; // "só para adultos" e "nudez ou sexo frequentes"
const HENTAI = 9130;
const NSFW = 24904;
const SEXUAL_CONTENT = 12095;

export const EXCLUDED_TAGS = [HENTAI, NSFW];

const ADULT_NAME = /hentai|nsfw|porn|futanari|\bfuta\b|\becchi\b|\bmilfs?\b|\bsex\b|\bsexy\b|\bxxx\b|\b18\+/i;
const EXTRA_NAME =
  /soundtrack|\bost\b|art ?book|\bdlc\b|season pass|expansion pass|supporter pack|wallpapers?\b|dedicated server|\bplaytest\b|\bdemo\b|\btrailer\b|\bsdk\b/i;

export function isAdult(item: Filterable) {
  if (item.content_descriptorids?.some((d) => ADULT_ONLY.includes(d))) return true;
  if (ADULT_NAME.test(item.name ?? "")) return true;
  const tags = [...(item.tags ?? [])].sort((a, b) => b.weight - a.weight).map((t) => t.tagid);
  if (tags.some((t) => EXCLUDED_TAGS.includes(t))) return true;
  // "Conteúdo sexual" entre as três tags principais é o tema do jogo; mais para
  // baixo é só um detalhe (Baldur's Gate 3, The Witcher 3).
  return tags.slice(0, 3).includes(SEXUAL_CONTENT);
}

export function isRealGame(item: Filterable) {
  return item.type === TYPE_GAME && !!item.name?.trim() && !EXTRA_NAME.test(item.name);
}
