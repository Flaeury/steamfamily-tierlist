import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { ApiError, fail, limit, requireUser } from "@/lib/http";

const MAX = 1024 * 1024;

/** Confere os primeiros bytes: o tipo informado pelo navegador pode ser falso. */
function sniff(b: Buffer): { ext: string; type: string } | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", type: "image/png" };
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    await limit("avatar", user.id, 10, 3600);
    if (Number(req.headers.get("content-length") ?? 0) > MAX + 10_000) throw new ApiError(413, "A imagem é grande demais");
    const file = (await req.formData()).get("avatar");
    if (!(file instanceof File) || file.size > MAX) throw new ApiError(400, "Envie uma imagem de até 1 MB");
    const buffer = Buffer.from(await file.arrayBuffer());
    const kind = sniff(buffer);
    if (!kind) throw new ApiError(400, "Use uma imagem JPG, PNG ou WebP");

    const bucket = db().storage.from("avatars");
    const path = `${user.id}/${crypto.randomUUID()}.${kind.ext}`;
    const { error } = await bucket.upload(path, buffer, { contentType: kind.type, cacheControl: "31536000" });
    if (error) throw error;
    const avatar_url = bucket.getPublicUrl(path).data.publicUrl;
    must(await db().from("users").update({ avatar_url }).eq("id", user.id));

    const old = user.avatar_url?.split("/avatars/")[1]?.split("?")[0];
    if (old?.startsWith(user.id)) await bucket.remove([old]);
    return NextResponse.json({ avatar_url });
  } catch (err) {
    return fail(err);
  }
}
