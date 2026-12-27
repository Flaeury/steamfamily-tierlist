import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db, must } from "@/lib/db";
import { ApiError, asPassword, fail, limit, readJson, requireUser } from "@/lib/http";
import { createSession } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const me = await requireUser({ allowTemp: true });
    await limit("password", me.id, 8, 3600);
    const { current, next } = await readJson(req);
    const password = asPassword(next);
    const row = must(await db().from("users").select("password_hash, session_version").eq("id", me.id).single())!;
    if (typeof current !== "string" || !(await bcrypt.compare(current, row.password_hash))) {
      throw new ApiError(403, "A senha atual não confere");
    }
    if (current === password) throw new ApiError(400, "A senha nova precisa ser diferente da atual");
    // Aumentar a versão derruba as sessões abertas em outros aparelhos.
    const version = row.session_version + 1;
    must(await db().from("users").update({ password_hash: await bcrypt.hash(password, 11), session_version: version, temp_password_until: null }).eq("id", me.id));
    await createSession(me.id, version);
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
