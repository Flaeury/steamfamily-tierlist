import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db, must } from "./db";

const COOKIE = "session";
const DAYS = 30;

export interface CurrentUser {
  id: string;
  username: string;
  avatar_url: string | null;
  is_admin: boolean;
  /** Entrou com senha provisória e ainda precisa criar a própria. */
  must_change: boolean;
}

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("Falta JWT_SECRET");
  return new TextEncoder().encode(value);
}

export async function createSession(userId: string, version: number) {
  const token = await new SignJWT({ userId, v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DAYS}d`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIE_FOR_TESTS !== "1",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * DAYS,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

/**
 * Usuário logado. Confere no banco a cada página: quem teve o acesso revogado
 * sai na hora, sem esperar a sessão vencer.
 */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  let payload;
  try {
    ({ payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] }));
  } catch {
    return null;
  }
  if (typeof payload.userId !== "string") return null;
  const user = must(
    await db()
      .from("users")
      .select("id, username, avatar_url, is_admin, approved, session_version, temp_password_until")
      .eq("id", payload.userId)
      .maybeSingle(),
  );
  if (!user || !user.approved) return null;
  if (user.session_version !== (typeof payload.v === "number" ? payload.v : 0)) return null;
  return { id: user.id, username: user.username, avatar_url: user.avatar_url, is_admin: user.is_admin, must_change: !!user.temp_password_until };
});

export async function requirePageUser(): Promise<CurrentUser> {
  const user = await getUser();
  if (!user) redirect("/login?sair=1");
  if (user.must_change) redirect("/nova-senha");
  return user;
}
