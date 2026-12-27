import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { canShow, family } from "@/lib/family";
import { ApiError, asAppid, fail, limit, readJson, requireUser } from "@/lib/http";
import { getChecked } from "@/lib/steam";

export async function PUT(req: Request) {
  try {
    const user = await requireUser();
    const body = await readJson(req);
    const appid = asAppid(body.appid);
    const weight = body.weight;
    if (weight !== -1 && weight !== 0 && weight !== 1 && weight !== 2 && weight !== 3) throw new ApiError(400, "Voto inválido");
    await limit("vote", user.id, 60, 60);

    if (weight === 0) {
      must(await db().from("likes").delete().eq("appid", appid).eq("user_id", user.id));
      return NextResponse.json({ success: true });
    }
    // Nome e tipo vêm da Steam, nunca do navegador.
    const [f, checked] = await Promise.all([family(), getChecked([appid])]);
    const item = checked.get(appid);
    if (!item || !canShow(f, item)) throw new ApiError(403, "Esse jogo não pode entrar na lista");
    if (f.owned.has(appid)) throw new ApiError(409, "A família já tem esse jogo");
    if (f.games.has(appid)) must(await db().from("games").update({ name: item.game.name }).eq("appid", appid));
    else must(await db().from("games").upsert({ appid, name: item.game.name }, { onConflict: "appid" }));
    must(await db().from("likes").upsert({ appid, user_id: user.id, weight }, { onConflict: "appid,user_id" }));
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
