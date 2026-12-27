import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db, must } from "@/lib/db";
import { ApiError, asUuid, fail, limit, readJson, requireAdmin } from "@/lib/http";

const HOURS = 48;
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789"; // sem i, l, o, 0 e 1, que confundem

/** Gera uma senha provisória. Ela aparece uma única vez: no banco fica só o hash. */
export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    await limit("admin-reset", admin.id, 30, 3600);
    const id = asUuid((await readJson(req)).userId);
    const user = must(await db().from("users").select("id, username, is_admin, approved, session_version").eq("id", id).maybeSingle());
    if (!user) throw new ApiError(404, "Pessoa não encontrada");
    if (user.is_admin) throw new ApiError(400, "Senha de admin só pode ser trocada pela própria pessoa");
    if (!user.approved) throw new ApiError(400, "Aprove o cadastro antes");
    const password = Array.from({ length: 12 }, () => LETTERS[randomInt(LETTERS.length)]).join("").replace(/(.{4})(?=.)/g, "$1-");
    must(
      await db().from("users").update({
        password_hash: await bcrypt.hash(password, 11),
        session_version: user.session_version + 1,
        temp_password_until: new Date(Date.now() + HOURS * 3_600_000).toISOString(),
        // Quem recorre à admin perdeu o autenticador; ele teria que ser ligado de novo.
        totp_enabled: false, totp_secret: null, totp_last_step: 0,
      }).eq("id", id),
    );
    return NextResponse.json({ password, username: user.username, hours: HOURS });
  } catch (err) {
    return fail(err);
  }
}
