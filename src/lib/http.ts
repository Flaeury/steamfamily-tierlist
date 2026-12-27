import "server-only";
import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { db, DbError } from "./db";
import { getUser, type CurrentUser } from "./session";

/** Erro que pode ser mostrado para quem está usando o site. */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function fail(err: unknown) {
  if (err instanceof ApiError) return NextResponse.json({ error: err.message }, { status: err.status });
  console.error(err);
  if (err instanceof DbError && err.outdated) {
    return NextResponse.json(
      { error: "O banco ainda não foi atualizado. A admin precisa rodar supabase/migracao-v2.sql." },
      { status: 503 },
    );
  }
  return NextResponse.json({ error: "Algo deu errado. Tente de novo em instantes." }, { status: 500 });
}

export async function readJson(req: Request, maxBytes = 16_384): Promise<Record<string, unknown>> {
  if (Number(req.headers.get("content-length") ?? 0) > maxBytes) throw new ApiError(413, "Texto grande demais");
  const text = await req.text();
  if (Buffer.byteLength(text) > maxBytes) throw new ApiError(413, "Texto grande demais");
  try {
    const value = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch {}
  throw new ApiError(400, "Dados inválidos");
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

const memory = new Map<string, { hits: number; reset: number }>();

/**
 * Limite de uso. O contador fica no banco, então vale para todas as instâncias.
 * Se o banco falhar, cai para um contador em memória em vez de liberar geral.
 * O IP entra embaralhado: nunca é guardado em texto puro.
 */
export async function limit(scope: string, id: string, max: number, seconds: number) {
  const key = `${scope}:${createHmac("sha256", process.env.JWT_SECRET ?? "").update(id).digest("base64url").slice(0, 22)}`;
  let allowed: boolean;
  const { data, error } = await db().rpc("hit_rate_limit", { p_key: key, p_max: max, p_window: seconds });
  if (error) {
    const now = Date.now();
    const entry = memory.get(key);
    if (memory.size > 5000) memory.clear();
    if (!entry || entry.reset < now) memory.set(key, { hits: 1, reset: now + seconds * 1000 });
    else entry.hits++;
    allowed = (memory.get(key)?.hits ?? 1) <= max;
  } else allowed = data === true;
  if (!allowed) throw new ApiError(429, "Muitas tentativas seguidas. Espere um pouco e tente de novo.");
}

export async function requireUser(options: { allowTemp?: boolean } = {}): Promise<CurrentUser> {
  const user = await getUser();
  if (!user) throw new ApiError(401, "Entre na sua conta primeiro");
  if (user.must_change && !options.allowTemp) throw new ApiError(403, "Crie sua senha nova antes de continuar");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.is_admin) throw new ApiError(403, "Só a admin pode fazer isso");
  return user;
}

export function asAppid(value: unknown): number {
  const n = typeof value === "string" && /^\d{1,10}$/.test(value) ? Number(value) : value;
  if (typeof n !== "number" || !Number.isInteger(n) || n <= 0 || n > 2_147_483_647) throw new ApiError(400, "Jogo inválido");
  return n;
}

export function asUuid(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value)) throw new ApiError(400, "Identificador inválido");
  return value;
}

export function asText(value: unknown, min: number, max: number, label: string): string {
  // remove caracteres de controle invisíveis, mantendo quebras de linha
  const text = typeof value === "string" ? value.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim() : "";
  if (text.length < min) throw new ApiError(400, `${label} não pode ficar em branco`);
  if (text.length > max) throw new ApiError(400, `${label} pode ter no máximo ${max} caracteres`);
  return text;
}

export function asUsername(value: unknown): string {
  const name = typeof value === "string" ? value.normalize("NFC").trim() : "";
  if (!/^[\p{L}\p{N}_. -]{3,24}$/u.test(name)) {
    throw new ApiError(400, "O nome precisa ter de 3 a 24 caracteres: letras, números, espaço, ponto, hífen ou _");
  }
  return name;
}

export function asPassword(value: unknown): string {
  if (typeof value !== "string" || value.length < 8) throw new ApiError(400, "A senha precisa ter pelo menos 8 caracteres");
  if (Buffer.byteLength(value) > 72) throw new ApiError(400, "A senha é longa demais");
  return value;
}

/** Escapa os curingas do ILIKE para comparar nomes sem diferenciar maiúsculas. */
export const likeExact = (value: string) => value.replace(/[\\%_]/g, "\\$&");
