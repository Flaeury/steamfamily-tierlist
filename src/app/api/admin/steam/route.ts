import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { ApiError, asUuid, fail, limit, readJson, requireAdmin } from "@/lib/http";
import { linkAccount, syncAccount } from "@/lib/steam-accounts";

/** Adiciona uma conta da família, mesmo que a pessoa não use o site. */
export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    await limit("steam-link", admin.id, 30, 3600);
    return NextResponse.json(await linkAccount((await readJson(req)).profile, null));
  } catch (err) {
    return fail(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdmin();
    await limit("steam-sync", admin.id, 30, 3600);
    const row = must(await db().from("steam_accounts").select("id, steam_id").eq("id", asUuid((await readJson(req)).id)).maybeSingle());
    if (!row) throw new ApiError(404, "Conta não encontrada");
    const status = await syncAccount(row);
    if (status === "privada") throw new ApiError(409, "Os jogos dessa conta estão privados na Steam");
    if (status === "erro") throw new ApiError(502, "A Steam não respondeu. Tente de novo daqui a pouco.");
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE(req: Request) {
  try {
    await requireAdmin();
    must(await db().from("steam_accounts").delete().eq("id", asUuid((await readJson(req)).id)));
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
