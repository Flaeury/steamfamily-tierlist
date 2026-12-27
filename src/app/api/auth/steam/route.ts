import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { fail, limit, readJson, requireUser } from "@/lib/http";
import { linkAccount } from "@/lib/steam-accounts";

export async function PUT(req: Request) {
  try {
    const user = await requireUser();
    await limit("steam-link", user.id, 10, 3600);
    return NextResponse.json(await linkAccount((await readJson(req)).profile, user.id));
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE() {
  try {
    const user = await requireUser();
    must(await db().from("steam_accounts").delete().eq("user_id", user.id));
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
