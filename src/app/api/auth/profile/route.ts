import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { ApiError, asUsername, fail, likeExact, limit, readJson, requireUser } from "@/lib/http";

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const username = asUsername((await readJson(req)).username);
    await limit("profile", user.id, 10, 3600);
    const taken = must(await db().from("users").select("id").ilike("username", likeExact(username)).neq("id", user.id).limit(1));
    if (taken?.length) throw new ApiError(409, "Esse nome já está em uso");
    const res = await db().from("users").update({ username }).eq("id", user.id);
    if (res.error?.code === "23505") throw new ApiError(409, "Esse nome já está em uso");
    must(res);
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
