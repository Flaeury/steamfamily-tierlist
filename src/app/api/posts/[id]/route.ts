import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { ApiError, asText, asUuid, fail, limit, readJson, requireUser } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const id = asUuid((await params).id);
    const body = asText((await readJson(req)).body, 1, 2000, "A mensagem");
    await limit("post", user.id, 15, 300);
    // O filtro por user_id garante que cada um só edita o que escreveu.
    const rows = must(await db().from("posts").update({ body, edited_at: new Date().toISOString() }).eq("id", id).eq("user_id", user.id).select("id"));
    if (!rows?.length) throw new ApiError(404, "Mensagem não encontrada");
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    let query = db().from("posts").delete().eq("id", asUuid((await params).id));
    if (!user.is_admin) query = query.eq("user_id", user.id);
    const rows = must(await query.select("id"));
    if (!rows?.length) throw new ApiError(404, "Mensagem não encontrada");
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
