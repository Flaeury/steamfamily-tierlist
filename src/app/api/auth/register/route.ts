import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db, must } from "@/lib/db";
import { ApiError, asPassword, asUsername, clientIp, fail, likeExact, limit, readJson } from "@/lib/http";

const MAX_PENDING = 50;

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const username = asUsername(body.username);
    const password = asPassword(body.password);
    await limit("register-ip", clientIp(req), 5, 3600);

    const { count, error } = await db().from("users").select("id", { count: "exact", head: true }).eq("approved", false);
    if (error) throw error;
    if ((count ?? 0) >= MAX_PENDING) throw new ApiError(503, "Há pedidos demais esperando aprovação. Fale direto com a admin.");

    const taken = must(await db().from("users").select("id").ilike("username", likeExact(username)).limit(1));
    if (taken?.length) throw new ApiError(409, "Esse nome já está em uso");

    const password_hash = await bcrypt.hash(password, 11);
    const inserted = await db().from("users").insert({ username, password_hash, approved: false, is_admin: false });
    if (inserted.error?.code === "23505") throw new ApiError(409, "Esse nome já está em uso");
    must(inserted);
    // Não cria sessão: só entra depois que a admin aprovar.
    return NextResponse.json({ success: true, pending: true });
  } catch (err) {
    return fail(err);
  }
}
