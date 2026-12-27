import { SITE } from "@/lib/site";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import QRCode from "qrcode";
import { db, must } from "@/lib/db";
import { ApiError, fail, limit, readJson, requireUser } from "@/lib/http";
import { newSecret, seal, spendCode } from "@/lib/totp";

async function withPassword(password: unknown) {
  const me = await requireUser();
  await limit("totp", me.id, 10, 900);
  const row = must(await db().from("users").select("id, username, password_hash, totp_secret, totp_enabled").eq("id", me.id).single())!;
  if (typeof password !== "string" || !(await bcrypt.compare(password, row.password_hash))) throw new ApiError(403, "A senha não confere");
  return row as { id: string; username: string; totp_secret: string | null; totp_enabled: boolean };
}

/** Começa a ativação: devolve o QR code. Só passa a valer depois de confirmar um código. */
export async function POST(req: Request) {
  try {
    const row = await withPassword((await readJson(req)).password);
    if (row.totp_enabled) throw new ApiError(409, "O autenticador já está ativado");
    const secret = newSecret();
    must(await db().from("users").update({ totp_secret: seal(secret), totp_last_step: 0 }).eq("id", row.id));
    const uri = `otpauth://totp/${encodeURIComponent(`${SITE}:${row.username}`)}?secret=${secret}&issuer=${encodeURIComponent(SITE)}`;
    return NextResponse.json({ secret, uri, qr: await QRCode.toDataURL(uri, { width: 240, margin: 2 }) });
  } catch (err) {
    return fail(err);
  }
}

/** Confirma o primeiro código e liga o autenticador. */
export async function PUT(req: Request) {
  try {
    const me = await requireUser();
    await limit("totp", me.id, 10, 900);
    const row = must(await db().from("users").select("id, totp_secret, totp_enabled").eq("id", me.id).single())!;
    if (row.totp_enabled) return NextResponse.json({ success: true });
    if (!(await spendCode(row, (await readJson(req)).code))) throw new ApiError(400, "Código incorreto. Digite o que aparece agora no aplicativo.");
    must(await db().from("users").update({ totp_enabled: true }).eq("id", me.id));
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const row = await withPassword((await readJson(req)).password);
    must(await db().from("users").update({ totp_enabled: false, totp_secret: null, totp_last_step: 0 }).eq("id", row.id));
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err);
  }
}
