import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { ApiError, asAppid, fail, readJson, requireAdmin } from "@/lib/http";
import { getChecked } from "@/lib/steam";

/** Bloquear esconde o jogo de todo mundo; liberar abre exceção no filtro automático. */
export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await readJson(req);
    const appid = asAppid(body.appid);
    if (body.action === "restore") {
      must(await db().from("blocked_games").delete().eq("appid", appid));
      must(await db().from("allowed_games").delete().eq("appid", appid));
      return NextResponse.json({ success: true });
    }
    if (body.action !== "block" && body.action !== "allow") throw new ApiError(400, "Ação inválida");
    const item = (await getChecked([appid]).catch(() => null))?.get(appid);
    if (body.action === "allow" && !item) throw new ApiError(404, "Não achei esse jogo na Steam");
    const name = item?.game.name ?? "";
    if (body.action === "block") {
      must(await db().from("allowed_games").delete().eq("appid", appid));
      must(await db().from("blocked_games").upsert({ appid, name, blocked_by: admin.id }, { onConflict: "appid" }));
    } else {
      must(await db().from("blocked_games").delete().eq("appid", appid));
      must(await db().from("allowed_games").upsert({ appid, name, allowed_by: admin.id }, { onConflict: "appid" }));
    }
    return NextResponse.json({ success: true, name });
  } catch (err) {
    return fail(err);
  }
}
