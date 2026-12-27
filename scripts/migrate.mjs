// Atualiza o banco antes de publicar. Roda no build de produção do Vercel.
// Se falhar, o build para e o site que já está no ar continua como está.
import { readFile } from "node:fs/promises";
import pg from "pg";

if (process.env.VERCEL_ENV !== "production") {
  console.log("Migração: só roda em produção, pulando.");
  process.exit(0);
}

const raw = process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL;
if (!raw) {
  console.warn("Migração: este projeto não tem POSTGRES_URL_NON_POOLING. Banco não atualizado por aqui.");
  process.exit(0);
}

// Confere se a conexão é do mesmo projeto Supabase que o site usa.
const ref = new URL(process.env.SUPABASE_URL).hostname.split(".")[0];
const url = new URL(raw);
if (!decodeURIComponent(url.username).includes(ref) && !url.hostname.includes(ref)) {
  throw new Error("Migração: POSTGRES_URL e SUPABASE_URL apontam para projetos diferentes. Nada foi alterado.");
}

url.searchParams.delete("sslmode");
const client = new pg.Client({
  connectionString: url.href,
  // A conexão é cifrada; o certificado do Supabase é de uma autoridade própria.
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15_000,
  statement_timeout: 60_000,
});
client.on("notice", (n) => n.severity !== "NOTICE" || !/already exists|skipping/.test(n.message ?? "") ? console.log("Banco:", n.message) : undefined);
await client.connect();
try {
  await client.query(await readFile(new URL("../supabase/migracao-v2.sql", import.meta.url), "utf8"));
  const { rows } = await client.query("select count(*)::int as pessoas, count(*) filter (where is_admin)::int as admins, count(*) filter (where not approved)::int as na_fila from public.users");
  console.log("Migração: banco atualizado.", rows[0]);
} finally {
  await client.end();
}
