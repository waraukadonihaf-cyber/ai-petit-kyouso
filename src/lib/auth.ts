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

export function makeSessionValue(userId: string, now = Date.now(), ttlMs = SESSION_DAYS * 24 * 60 * 60 * 1000): string {
  const exp = now + ttlMs;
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
  jar.delete(VIEW_COOKIE);
}

/** 実際にログインしている本人 */
export async function realUser(): Promise<User | null> {
  const jar = await cookies();
  const userId = readSessionValue(jar.get(COOKIE)?.value);
  if (!userId) return null;
  return prisma.user.findUnique({ where: { id: userId } });
}

// ---- 運営の「この人の画面を見る」（見るだけ） ----

const VIEW_COOKIE = "pk_view_as";
export const VIEW_MINUTES = 60;

export function makeViewValue(opsId: string, targetId: string, logId: string, now = Date.now()): string {
  return makeSessionValue(`${opsId}~${targetId}~${logId}`, now, VIEW_MINUTES * 60 * 1000);
}

export async function setViewCookie(value: string) {
  const jar = await cookies();
  jar.set(VIEW_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: VIEW_MINUTES * 60,
  });
}

export async function clearViewCookie() {
  const jar = await cookies();
  jar.delete(VIEW_COOKIE);
}

/**
 * 運営が誰かの画面を見ているときだけ値を返す。
 * 本人が運営で、その運営が始めた表示で、期限内で、相手が運営でないときだけ有効。
 */
export async function viewAsState(): Promise<{ ops: User; target: User; logId: string } | null> {
  const real = await realUser();
  if (!real || real.role !== "OPS") return null;
  const jar = await cookies();
  const raw = readSessionValue(jar.get(VIEW_COOKIE)?.value);
  if (!raw) return null;
  const [opsId, targetId, logId] = raw.split("~");
  if (opsId !== real.id || !targetId || !logId) return null;
  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target || target.role === "OPS") return null;
  return { ops: real, target, logId };
}

/** 画面に表示する人（運営が見ているときは、見ている相手） */
export async function currentUser(): Promise<User | null> {
  const view = await viewAsState();
  if (view) return view.target;
  return realUser();
}

/** 画面を表示するとき用。役割が合わなければログイン画面へ。先生・相談者は必ずサロンに属する */
export async function requireRole(...roles: Role[]): Promise<User & { salonId: string | null }> {
  const user = await currentUser();
  if (!user || !roles.includes(user.role)) redirect("/login");
  return user;
}

export async function requireSalonUser(...roles: Role[]): Promise<User & { salonId: string }> {
  const user = await requireRole(...roles);
  if (!user.salonId) redirect("/login");
  return user as User & { salonId: string };
}

export class ViewOnlyError extends Error {
  constructor() {
    super("いまは「見るだけ」の表示中なので、操作できません。上の帯から運営の画面にもどってください。");
  }
}

/** 操作（保存・送信など）用。運営が「見るだけ」表示中なら止める */
export async function requireActor(...roles: Role[]): Promise<User & { salonId: string | null }> {
  if (await viewAsState()) throw new ViewOnlyError();
  return requireRole(...roles);
}

export async function requireSalonActor(...roles: Role[]): Promise<User & { salonId: string }> {
  if (await viewAsState()) throw new ViewOnlyError();
  return requireSalonUser(...roles);
}

export function homeFor(role: Role): string {
  return role === "OPS" ? "/admin" : role === "SUPPORTER" ? "/s" : "/c";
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
