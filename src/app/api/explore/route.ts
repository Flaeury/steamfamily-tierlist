import { NextResponse } from "next/server";
import { explore } from "@/lib/explore";
import { fail, limit, requireUser } from "@/lib/http";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    await limit("explore", user.id, 60, 60);
    const p = new URL(req.url).searchParams;
    const start = Math.min(Math.max(Number.parseInt(p.get("inicio") ?? "0", 10) || 0, 0), 1000);
    return NextResponse.json(await explore(user.id, p.get("aba") ?? "", p.get("genero") ?? "", start));
  } catch (err) {
    return fail(err);
  }
}
