import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const PASSWORD_MIN = 8;

/** ログインIDは半角英数字と . _ - の3〜30文字。大文字・全角は小文字・半角にそろえる */
export function normalizeLoginId(raw: string): string | null {
  const id = raw.normalize("NFKC").trim().toLowerCase();
  return /^[a-z0-9._-]{3,30}$/.test(id) ? id : null;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored) return false;
  const [kind, saltB64, keyB64] = stored.split("$");
  if (kind !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const key = await scryptAsync(password, Buffer.from(saltB64, "base64"), expected.length);
  return timingSafeEqual(key, expected);
}

/** 新しいパスワードのチェック。問題があればメッセージを返す */
export function passwordProblem(pw: string, again: string): string | null {
  if (pw.length < PASSWORD_MIN) return `パスワードは${PASSWORD_MIN}文字以上にしてください。`;
  if (pw.length > 200) return "パスワードが長すぎます。";
  if (pw !== again) return "確認用のパスワードが一致しません。";
  return null;
}
