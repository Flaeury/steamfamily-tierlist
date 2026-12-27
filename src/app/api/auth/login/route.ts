import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db, must } from "@/lib/db";
import { ApiError, clientIp, fail, likeExact, limit, readJson } from "@/lib/http";
import { createSession } from "@/lib/session";
import { spendCode } from "@/lib/totp";

// Comparado quando o usuário não existe, para a resposta demorar o mesmo tempo
// e ninguém descobrir quais nomes têm conta.
const DUMMY = bcrypt.hashSync("senha-que-nao-existe", 10);

export async function POST(req: Request) {
  try {
    const { username, password, code } = await readJson(req);
    if (typeof username !== "string" || typeof password !== "string" || !username.trim() || username.length > 60 || password.length > 200) {
      throw new ApiError(400, "Preencha usuário e senha");
    }
    const name = username.trim();
    const ip = clientIp(req);
    await limit("login-ip", ip, 30, 600);
    await limit("login-user", `${ip}|${name.toLowerCase()}`, 8, 600);

    const rows = must(
      await db().from("users").select("id, username, password_hash, approved, session_version, temp_password_until, totp_secret, totp_enabled").ilike("username", likeExact(name)).limit(5),
    ) as { id: string; username: string; password_hash: string; approved: boolean; session_version: number; temp_password_until: string | null; totp_secret: string | null; totp_enabled: boolean }[];
    const user = rows.find((r) => r.username === name) ?? rows[0];
    const matches = await bcrypt.compare(password, user?.password_hash ?? DUMMY);
    if (!user || !matches) throw new ApiError(401, "Usuário ou senha incorretos");
    if (!user.approved) throw new ApiError(403, "Seu cadastro ainda está esperando a aprovação da admin. Avise que você se cadastrou!");

    if (user.temp_password_until && Date.parse(user.temp_password_until) < Date.now()) {
      throw new ApiError(403, "Essa senha provisória venceu. Peça outra para a admin.");
    }
    if (user.totp_enabled) {
      if (!code) return NextResponse.json({ needsCode: true });
      await limit("login-code", user.id, 8, 600);
      if (!(await spendCode(user, code))) throw new ApiError(401, "Código incorreto ou já usado. Espere o próximo aparecer no aplicativo.");
    }

    await createSession(user.id, user.session_version);
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
