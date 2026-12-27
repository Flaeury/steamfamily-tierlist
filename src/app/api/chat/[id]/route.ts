import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { ApiError, asUuid, fail, requireUser } from "@/lib/http";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    let query = db().from("chat_messages").delete().eq("id", asUuid((await params).id));
    if (!user.is_admin) query = query.eq("user_id", user.id);
    if (!must(await query.select("id"))?.length) throw new ApiError(404, "Mensagem não encontrada");
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
