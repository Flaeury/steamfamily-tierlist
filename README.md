# Tier List da Família

Site fechado onde a nossa família Steam vota nos próximos jogos, compara preços e conversa sobre cada um.

## Publicar

Envie para o GitHub na `main`: o Vercel atualiza o banco (`scripts/migrate.mjs` roda `supabase/migracao-v2.sql`) e publica. Se o banco falhar, o site que está no ar não muda.

## Variáveis de ambiente (Vercel)

| Nome | Para quê | Obrigatória |
| --- | --- | --- |
| `SUPABASE_URL` | endereço do banco | sim |
| `SUPABASE_SERVICE_ROLE_KEY` | acesso do servidor ao banco | sim |
| `JWT_SECRET` | assina as sessões | sim |
| `GGDEALS_API_KEY` | menor preço e mínimo histórico em real | não |
| `ITAD_API_KEY` | preço loja por loja (IsThereAnyDeal) | não |
| `STEAM_API_KEY` | lê a biblioteca de cada conta Steam ligada | para a biblioteca automática |


## Como as coisas funcionam

- **Ranking:** Talvez vale 1, Quero vale 2, Quero muito vale 3. A letra é a soma dividida pelo máximo possível (todo mundo querendo muito): S a partir de 75%, A de 50%, B de 25%.
- **Filtro (`src/lib/filter.ts`):** usa o tipo e a classificação de conteúdo da própria Steam. A admin pode bloquear ou liberar qualquer jogo.
- **Dados da Steam (`src/lib/steam.ts`):** vêm de rotas públicas, mas sem documentação oficial. Se a Valve mudar algo, é ali que se conserta.
- **Biblioteca automática (`src/lib/steam-accounts.ts`):** relê cada conta Steam a cada 12 horas, quando alguém abre o site. A pessoa precisa deixar "Detalhes dos jogos" como Público. A lista da Família Steam em si não tem rota estável: o acesso vence todo dia.
- **Senhas:** com o autenticador ligado a pessoa troca sozinha em `/esqueci`. Sem ele, a admin gera uma provisória de 48 horas. Trocar `JWT_SECRET` desconecta todos e invalida os autenticadores.
- **Preços (`src/lib/prices.ts`):** GG.deals, IsThereAnyDeal e CheapShark. Se um cair, os outros continuam. As regras do GG.deals exigem crédito com link onde os preços aparecem; não remova.
- **Segurança:** `src/middleware.ts` (CSP, origem, rajadas), `src/lib/http.ts` (limites e validação), `src/lib/session.ts` (aprovação conferida a cada página).

## Rodar no computador

```bash
npm install
npm run dev
```

Crie um `.env.local` com as variáveis obrigatórias. Ele já está no `.gitignore`.
