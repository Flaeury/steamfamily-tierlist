import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { canShow, family } from "@/lib/family";
import { ApiError, asAppid, fail, limit, readJson, requireUser } from "@/lib/http";
import { getChecked } from "@/lib/steam";

/** Marca ou desmarca "já temos". Os votos ficam guardados, caso alguém marque sem querer. */
export async function PUT(req: Request) {
  try {
    const user = await requireUser();
    const body = await readJson(req);
    const appid = asAppid(body.appid);
    if (typeof body.owned !== "boolean") throw new ApiError(400, "Dados inválidos");
    await limit("library", user.id, 40, 60);

    if (!body.owned) {
      const owners = (await family()).steamOwners.get(appid);
      if (owners) throw new ApiError(409, `Esse jogo está na conta Steam de ${owners.join(", ")}`);
      must(await db().from("games").update({ purchased: false, purchased_by: null, purchased_at: null }).eq("appid", appid));
      return NextResponse.json({ success: true });
    }
    const [f, checked] = await Promise.all([family(), getChecked([appid])]);
    const item = checked.get(appid);
    if (!item || !canShow(f, item)) throw new ApiError(403, "Esse jogo não pode entrar na biblioteca");
    must(
      await db().from("games").upsert(
        { appid, name: item.game.name, purchased: true, purchased_by: user.id, purchased_at: new Date().toISOString() },
        { onConflict: "appid" },
      ),
    );
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
