import "server-only";
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { db, must } from "./db";

// Códigos de 6 dígitos a cada 30 segundos (RFC 6238), o padrão do Google
// Authenticator, Microsoft Authenticator, Authy e do app Senhas do iPhone.
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP = 30;

export function newSecret() {
  let bits = "";
  for (const byte of randomBytes(20)) bits += byte.toString(2).padStart(8, "0");
  return bits.match(/.{5}/g)!.map((b) => ALPHABET[parseInt(b, 2)]).join("");
}

function decode(secret: string) {
  let bits = "";
  for (const c of secret) bits += ALPHABET.indexOf(c).toString(2).padStart(5, "0");
  return Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
}

export function codeAt(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = createHmac("sha1", decode(secret)).update(counter).digest();
  const offset = hash[19] & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** Passo de tempo em que o código vale (tolera 30 s de relógio adiantado ou atrasado), ou null. */
function matchStep(secret: string, code: string) {
  const now = Math.floor(Date.now() / 1000 / STEP);
  for (const step of [now, now - 1, now + 1]) {
    if (timingSafeEqual(Buffer.from(codeAt(secret, step)), Buffer.from(code))) return step;
  }
  return null;
}

const cipherKey = () => Buffer.from(hkdfSync("sha256", process.env.JWT_SECRET!, "", "autenticador", 32));

export function seal(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", cipherKey(), iv);
  const body = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

export function open(sealed: string) {
  const data = Buffer.from(sealed, "base64");
  const decipher = createDecipheriv("aes-256-gcm", cipherKey(), data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8");
}

/** Confere o código e o gasta: o mesmo código nunca vale duas vezes. */
export async function spendCode(user: { id: string; totp_secret: string | null }, input: unknown): Promise<boolean> {
  const code = typeof input === "string" ? input.replace(/\s/g, "") : "";
  if (!user.totp_secret || !/^\d{6}$/.test(code)) return false;
  const step = matchStep(open(user.totp_secret), code);
  if (step === null) return false;
  const rows = must(await db().from("users").update({ totp_last_step: step }).eq("id", user.id).lt("totp_last_step", step).select("id"));
  return !!rows?.length;
}
