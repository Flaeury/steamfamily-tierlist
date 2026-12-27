import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { ApiError, asUuid, fail, limit, readJson, requireUser } from "@/lib/http";
import { sniff } from "@/lib/image";

const MAX = 600 * 1024;

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    await limit("sticker", user.id, 20, 3600);
    if (Number(req.headers.get("content-length") ?? 0) > MAX + 10_000) throw new ApiError(413, "A imagem é grande demais");
    const file = (await req.formData()).get("sticker");
    if (!(file instanceof File) || file.size > MAX) throw new ApiError(400, "Envie uma imagem de até 600 KB");
    const buffer = Buffer.from(await file.arrayBuffer());
    const kind = sniff(buffer);
    if (!kind) throw new ApiError(400, "Use uma imagem JPG, PNG ou WebP");
    const bucket = db().storage.from("stickers");
    const path = `${user.id}/${crypto.randomUUID()}.${kind.ext}`;
    const upload = () => bucket.upload(path, buffer, { contentType: kind.type, cacheControl: "31536000" });
    let { error } = await upload();
    if (error && /bucket not found/i.test(error.message)) {
      // A pasta ainda não existe neste projeto: cria e tenta mais uma vez.
      await db().storage.createBucket("stickers", { public: true });
      ({ error } = await upload());
    }
    if (error) throw error;
    const sticker = must(await db().from("chat_stickers").insert({ user_id: user.id, url: bucket.getPublicUrl(path).data.publicUrl }).select("id, url, user_id").single());
    return NextResponse.json({ sticker });
  } catch (err) {
    return fail(err);
  }
}

/** Tira do painel. Quem criou ou a admin; as mensagens antigas continuam com a figurinha. */
export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    let query = db().from("chat_stickers").update({ hidden: true }).eq("id", asUuid((await readJson(req)).id));
    if (!user.is_admin) query = query.eq("user_id", user.id);
    if (!must(await query.select("id"))?.length) throw new ApiError(404, "Figurinha não encontrada");
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
