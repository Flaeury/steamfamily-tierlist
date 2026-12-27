import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { assertGame } from "@/lib/guards";
import { ApiError, asAppid, asText, asUuid, fail, limit, readJson, requireUser } from "@/lib/http";

export async function POST(req: Request, { params }: { params: Promise<{ appid: string }> }) {
  try {
    const user = await requireUser();
    const appid = asAppid((await params).appid);
    const body = await readJson(req);
    const text = asText(body.body, 1, 2000, "A mensagem");
    await limit("post", user.id, 15, 300);
    await assertGame(appid);
    let parent_id: string | null = null;
    if (body.parent_id) {
      const parent = must(
        await db().from("posts").select("id, appid, parent_id").eq("id", asUuid(body.parent_id)).maybeSingle(),
      ) as { id: string; appid: number; parent_id: string | null } | null;
      if (!parent || parent.appid !== appid) throw new ApiError(404, "Essa mensagem foi apagada");
      parent_id = parent.parent_id ?? parent.id; // só um nível de resposta
    }
    must(await db().from("posts").insert({ appid, user_id: user.id, parent_id, body: text }));
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
