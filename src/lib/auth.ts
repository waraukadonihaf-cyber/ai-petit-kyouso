import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role, User } from "@prisma/client";
import { prisma } from "./db";

const COOKIE = "pk_session";
const SESSION_DAYS = 30;

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET が未設定か短すぎます（16文字以上）");
  return s;
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function makeSessionValue(userId: string, now = Date.now()): string {
  const exp = now + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `${userId}.${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function readSessionValue(value: string | undefined, now = Date.now()): string | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [userId, expStr, sig] = parts;
  const expected = sign(`${userId}.${expStr}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(expStr) < now) return null;
  return userId;
}

export async function startSession(userId: string) {
  const jar = await cookies();
  jar.set(COOKIE, makeSessionValue(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const userId = readSessionValue(jar.get(COOKIE)?.value);
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user) await touchLastUsed(user);
  return user;
}

const TOUCH_MS = 60 * 60 * 1000;

/** 「最後に使った日」を残す。毎回は書かず、1時間たっていたら書く。失敗しても画面は止めない */
export async function touchLastUsed(user: Pick<User, "id" | "lastUsedAt">, now = new Date()) {
  const limit = new Date(now.getTime() - TOUCH_MS);
  if (user.lastUsedAt && user.lastUsedAt > limit) return;
  try {
    await prisma.user.updateMany({
      where: { id: user.id, OR: [{ lastUsedAt: null }, { lastUsedAt: { lte: limit } }] },
      data: { lastUsedAt: now },
    });
  } catch (err) {
    console.error("[auth] 最後に使った日を残せませんでした", err);
  }
}

/** 役割が合わなければログイン画面へ。先生・相談者は必ずサロンに属する */
export async function requireRole(...roles: Role[]): Promise<User & { salonId: string | null }> {
  const user = await currentUser();
  if (!user || !roles.includes(user.role)) redirect(loginPathFor(roles[0]));
  return user;
}

export async function requireSalonUser(...roles: Role[]): Promise<User & { salonId: string }> {
  const user = await requireRole(...roles);
  if (!user.salonId) redirect(loginPathFor(roles[0]));
  return user as User & { salonId: string };
}

/** 役割ごとの、決まったログイン画面 */
export function loginPathFor(role: Role): string {
  return role === "OPS" ? "/login/unei" : role === "SUPPORTER" ? "/login/sensei" : "/login";
}

export function homeFor(role: Role): string {
  return role === "OPS" ? "/admin" : role === "SUPPORTER" ? "/s" : "/c";
}

/** 役割ごとの「自分のID・パスワード」。それぞれのメニューを残したまま開く */
export function accountPathFor(role: Role): string {
  return `${homeFor(role)}/account`;
}

// ---- ログイン用リンク ----

export function newToken(): string {
  return randomBytes(24).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function baseUrl(): string {
  return (process.env.APP_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
}
