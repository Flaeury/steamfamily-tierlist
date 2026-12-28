import { NextResponse } from "next/server";
import { addMessage, chatPage, chatVersion } from "@/lib/chat";
import { ranking } from "@/lib/family";
import { assertGame } from "@/lib/guards";
import { ApiError, asAppid, asText, asUuid, fail, limit, readJson, requireUser } from "@/lib/http";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const p = new URL(req.url).searchParams;
    if (p.has("sugestoes")) {
      const top = (await ranking(user.id)).slice(0, 12);
      return NextResponse.json({ items: top.map(({ game, myVote, votes, owned }) => ({ game, myVote, votes, owned })) });
    }
    const before = p.get("antes");
    if (before) {
      if (Number.isNaN(Date.parse(before))) throw new ApiError(400, "Data inválida");
      return NextResponse.json(await chatPage(user.id, before));
    }
    const known = p.get("versao");
    if (known && (await chatVersion()).version === known) return NextResponse.json({ same: true });
    return NextResponse.json(await chatPage(user.id));
  } catch (err) {
    return fail(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = await readJson(req);
    await limit("chat", user.id, 30, 60);
    const appid = b.appid ? asAppid(b.appid) : null;
    if (appid) await assertGame(appid);
    const message = await addMessage(user.id, {
      body: b.body ? asText(b.body, 0, 2000, "A mensagem") : "",
      sticker: typeof b.sticker === "string" ? b.sticker : null,
      stickerId: b.stickerId ? asUuid(b.stickerId) : null,
      appid,
      replyTo: b.replyTo ? asUuid(b.replyTo) : null,
    });
    return NextResponse.json({ message });
  } catch (err) {
    return fail(err);
  }
}
