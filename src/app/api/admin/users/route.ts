import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { ApiError, asUuid, fail, readJson, requireAdmin } from "@/lib/http";

async function target(value: unknown, adminId: string) {
  const id = asUuid(value);
  const user = must(await db().from("users").select("id, is_admin, session_version").eq("id", id).maybeSingle());
  if (!user) throw new ApiError(404, "Pessoa não encontrada");
  if (user.is_admin || id === adminId) throw new ApiError(400, "Contas de admin não podem ser alteradas por aqui");
  return user as { id: string; session_version: number };
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdmin();
    const { userId, approved } = await readJson(req);
    if (typeof approved !== "boolean") throw new ApiError(400, "Dados inválidos");
    const user = await target(userId, admin.id);
    must(await db().from("users").update({ approved, session_version: user.session_version + 1 }).eq("id", user.id));
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdmin();
    const user = await target((await readJson(req)).userId, admin.id);
    must(await db().from("games").update({ purchased_by: null }).eq("purchased_by", user.id));
    must(await db().from("likes").delete().eq("user_id", user.id));
    must(await db().from("users").delete().eq("id", user.id));
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
