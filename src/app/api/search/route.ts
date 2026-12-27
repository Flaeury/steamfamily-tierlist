import { NextResponse } from "next/server";
import { cardsFor } from "@/lib/family";
import { fail, limit, requireUser } from "@/lib/http";
import { searchIds } from "@/lib/steam";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const term = (new URL(req.url).searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 60);
    if (term.length < 2) return NextResponse.json({ items: [] });
    await limit("search", user.id, 60, 60);
    const items = await cardsFor(user.id, (await searchIds(term)).slice(0, 12), true);
    return NextResponse.json({ items: items.slice(0, 7) });
  } catch (err) {
    return fail(err);
  }
}
