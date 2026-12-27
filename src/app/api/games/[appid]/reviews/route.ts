import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { assertGame } from "@/lib/guards";
import { ApiError, asAppid, asText, fail, limit, readJson, requireUser } from "@/lib/http";

type Ctx = { params: Promise<{ appid: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const appid = asAppid((await params).appid);
    const body = await readJson(req);
    const text = asText(body.body, 0, 2000, "O comentário");
    const { rating, recommend } = body;
    if (typeof recommend !== "boolean") throw new ApiError(400, "Diga se recomenda ou não");
    if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, "Dê uma nota de 1 a 5");
    await limit("review", user.id, 20, 600);
    await assertGame(appid);
    must(
      await db().from("reviews").upsert(
        { appid, user_id: user.id, recommend, rating, body: text, updated_at: new Date().toISOString() },
        { onConflict: "appid,user_id" },
      ),
    );
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    must(await db().from("reviews").delete().eq("appid", asAppid((await params).appid)).eq("user_id", user.id));
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
