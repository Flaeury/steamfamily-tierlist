import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db, must } from "@/lib/db";
import { ApiError, asPassword, clientIp, fail, likeExact, limit, readJson } from "@/lib/http";
import { spendCode } from "@/lib/totp";

// A mesma resposta para nome errado, código errado e conta sem autenticador:
// assim ninguém descobre quem tem conta ou quem está sem proteção.
const REFUSED = "Não deu certo. Confira o nome e o código. Se você nunca ativou o autenticador, peça uma senha nova para a admin.";

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const name = typeof body.username === "string" ? body.username.trim().slice(0, 60) : "";
    if (!name) throw new ApiError(400, "Digite seu nome de usuário");
    const password = asPassword(body.password);
    // Limites por conta, e não só por IP: 15 tentativas por dia deixam inviável adivinhar 6 dígitos.
    await limit("reset-ip", clientIp(req), 15, 900);
    await limit("reset-user", name.toLowerCase(), 5, 900);
    await limit("reset-user-day", name.toLowerCase(), 15, 86_400);

    const rows = must(
      await db().from("users").select("id, username, approved, session_version, totp_secret, totp_enabled").ilike("username", likeExact(name)).limit(5),
    ) as { id: string; username: string; approved: boolean; session_version: number; totp_secret: string | null; totp_enabled: boolean }[];
    const user = rows.find((r) => r.username === name) ?? rows[0];
    if (!user || !user.approved || !user.totp_enabled || !(await spendCode(user, body.code))) throw new ApiError(403, REFUSED);

    must(
      await db().from("users")
        .update({ password_hash: await bcrypt.hash(password, 11), session_version: user.session_version + 1, temp_password_until: null })
        .eq("id", user.id),
    );
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
