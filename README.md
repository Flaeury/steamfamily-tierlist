# Tier List da Família

Site fechado onde a nossa família Steam vota nos próximos jogos, compara preços e conversa sobre cada um.

## Publicar a versão 2

A ordem importa:

1. **Banco:** abra o SQL Editor do Supabase, cole `supabase/migracao-v2.sql` inteiro e rode. O site antigo continua funcionando depois disso.
2. **Código:** envie para o GitHub. O Vercel publica sozinho.

## Variáveis de ambiente (Vercel)

| Nome | Para quê | Obrigatória |
| --- | --- | --- |
| `SUPABASE_URL` | endereço do banco | sim |
| `SUPABASE_SERVICE_ROLE_KEY` | acesso do servidor ao banco | sim |
| `JWT_SECRET` | assina as sessões | sim |
| `GGDEALS_API_KEY` | menor preço e mínimo histórico em real | não |
| `ITAD_API_KEY` | preço loja por loja (IsThereAnyDeal) | não |

`STEAM_API_KEY` não é mais usada.

## Como as coisas funcionam

- **Ranking:** Talvez vale 1, Quero vale 2, Quero muito vale 3. A letra é a soma dividida pelo máximo possível (todo mundo querendo muito): S a partir de 75%, A de 50%, B de 25%.
- **Filtro (`src/lib/filter.ts`):** usa o tipo e a classificação de conteúdo da própria Steam. A admin pode bloquear ou liberar qualquer jogo.
- **Dados da Steam (`src/lib/steam.ts`):** vêm de rotas públicas, mas sem documentação oficial. Se a Valve mudar algo, é ali que se conserta.
- **Preços (`src/lib/prices.ts`):** GG.deals, IsThereAnyDeal e CheapShark. Se um cair, os outros continuam. As regras do GG.deals exigem crédito com link onde os preços aparecem; não remova.
- **Segurança:** `src/middleware.ts` (CSP, origem, rajadas), `src/lib/http.ts` (limites e validação), `src/lib/session.ts` (aprovação conferida a cada página).

## Rodar no computador

```bash
npm install
npm run dev
```

Crie um `.env.local` com as variáveis obrigatórias. Ele já está no `.gitignore`.
