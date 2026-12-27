-- Tier List da Família Steam: atualização do banco (v2)
-- Cole tudo no SQL Editor do Supabase e clique em Run.
-- Pode rodar mais de uma vez. Não apaga usuários, votos nem jogos,
-- e o site antigo continua funcionando depois dela.

begin;

-- 1. Colunas novas -----------------------------------------------------------
-- Permite encerrar as sessões de alguém ao revogar o acesso ou trocar a senha.
alter table public.users add column if not exists session_version integer not null default 0;

-- Força do voto: 1 = talvez, 2 = quero, 3 = quero muito.
-- As curtidas que já existem viram "quero".
alter table public.likes add column if not exists weight smallint not null default 2;
do $$ begin
  alter table public.likes add constraint likes_weight_check check (weight between 1 and 3);
exception when duplicate_object then null; end $$;

-- Um voto por pessoa em cada jogo (remove só repetições idênticas, se houver).
delete from public.likes a using public.likes b
  where a.ctid < b.ctid and a.appid = b.appid and a.user_id = b.user_id;
create unique index if not exists likes_appid_user_idx on public.likes (appid, user_id);

-- 2. Avaliações e conversas ---------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  appid bigint not null,
  user_id uuid not null references public.users(id) on delete cascade,
  recommend boolean not null,
  rating smallint not null check (rating between 1 and 5),
  body text not null default '' check (char_length(body) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (appid, user_id)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  appid bigint not null,
  user_id uuid not null references public.users(id) on delete cascade,
  parent_id uuid references public.posts(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index if not exists posts_appid_idx on public.posts (appid, created_at);
create index if not exists posts_recent_idx on public.posts (created_at desc);
create index if not exists posts_parent_idx on public.posts (parent_id);

-- 3. Exceções do filtro -------------------------------------------------------
-- Jogos que o filtro barrou, mas a admin decidiu liberar.
create table if not exists public.allowed_games (
  appid bigint primary key,
  name text not null default '',
  allowed_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Limite de tentativas -----------------------------------------------------
create table if not exists public.rate_limits (
  key text primary key,
  hits integer not null,
  reset_at timestamptz not null
);
create index if not exists rate_limits_reset_idx on public.rate_limits (reset_at);

-- Soma 1 de forma atômica e responde se ainda está dentro do limite.
create or replace function public.hit_rate_limit(p_key text, p_max integer, p_window integer)
returns boolean language plpgsql set search_path = '' as $$
declare v_hits integer;
begin
  if random() < 0.02 then
    delete from public.rate_limits where reset_at < now() - interval '1 hour';
  end if;
  insert into public.rate_limits as r (key, hits, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window))
  on conflict (key) do update set
    hits = case when r.reset_at < now() then 1 else r.hits + 1 end,
    reset_at = case when r.reset_at < now() then now() + make_interval(secs => p_window) else r.reset_at end
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;
revoke all on function public.hit_rate_limit(text, integer, integer) from public;
do $$ begin
  revoke all on function public.hit_rate_limit(text, integer, integer) from anon, authenticated;
  grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
exception when undefined_object then null; end $$;

-- 5. Tranca as tabelas --------------------------------------------------------
-- Com RLS ligado e sem políticas, só o servidor do site (service_role) lê e
-- escreve. A chave pública do Supabase deixa de enxergar qualquer coisa.
alter table public.users enable row level security;
alter table public.games enable row level security;
alter table public.likes enable row level security;
alter table public.blocked_games enable row level security;
alter table public.reviews enable row level security;
alter table public.posts enable row level security;
alter table public.allowed_games enable row level security;
alter table public.rate_limits enable row level security;

commit;

-- 6. Nome de usuário único sem diferenciar maiúsculas ---------------------------
do $$ begin
  create unique index if not exists users_username_lower_idx on public.users (lower(username));
exception when unique_violation then
  raise notice 'Existem nomes que só mudam em maiúsculas/minúsculas; índice não criado.';
end $$;

-- 7. Pasta dos avatares ---------------------------------------------------------
do $$ begin
  insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
  on conflict (id) do nothing;
exception when undefined_table or invalid_schema_name then null; end $$;

notify pgrst, 'reload schema';
