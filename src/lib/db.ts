import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Cliente com a service role: só pode ser importado no servidor. */
export function db(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("Faltam SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY");
    client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}

export class DbError extends Error {
  constructor(message: string, public outdated: boolean) {
    super(message);
  }
}

// tabela, coluna ou função que ainda não existe
const OUTDATED = new Set(["42P01", "42703", "42883", "PGRST200", "PGRST202", "PGRST204", "PGRST205"]);

/** Devolve os dados ou lança erro: nenhuma falha do banco passa em silêncio. */
export function must<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) throw new DbError(res.error.message, OUTDATED.has(res.error.code ?? ""));
  return res.data;
}
