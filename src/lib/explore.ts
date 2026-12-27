import "server-only";
import { GENRES } from "./catalog";
import { canShow, cardsFor, family, recommendations, toCard } from "./family";
import { newReleaseIds, queryStore } from "./steam";
import type { CardData } from "./types";

export interface ExplorePage { items: CardData[]; next: number | null; personal?: boolean }

/** Fora o que a família já tem e o que a pessoa disse que não quer. */
const wanted = (c: CardData) => !c.owned && c.myVote !== -1;

/** Conteúdo de uma aba do Explorar. O gênero combina com qualquer aba, menos "Para você" e "Lançamentos". */
export async function explore(userId: string, tab: string, genre: string, start = 0): Promise<ExplorePage> {
  const tag = GENRES.find((g) => g.key === genre)?.tag;
  if (!tag && tab === "voce") {
    const { cards, personal } = await recommendations(userId);
    return { items: cards, next: null, personal };
  }
  if (!tag && tab === "lancamentos") {
    return { items: (await cardsFor(userId, await newReleaseIds())).filter(wanted), next: null };
  }

  const f = await family();
  const options =
    tab === "promocoes" ? { minDiscount: 40 } : tab === "breve" ? { comingSoon: true } : tag ? { sort: 10 } : { sort: 12 };
  const items: CardData[] = [];
  let next: number | null = start;
  // O filtro e a biblioteca podem esvaziar uma página; nesse caso busca a seguinte.
  for (let i = 0; i < 5 && next !== null && items.length < 12; i++) {
    const page: Awaited<ReturnType<typeof queryStore>> = await queryStore({ ...options, tag, start: next });
    items.push(...page.items.filter((c) => canShow(f, c)).map((c) => toCard(f, userId, c.game)).filter(wanted));
    next = page.next;
  }
  return { items, next };
}
