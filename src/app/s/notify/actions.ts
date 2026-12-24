"use server";

import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { KINDS, TIMINGS, isPushEndpoint } from "@/lib/notifyRules";
import { sendPush } from "@/lib/push";

export type Subscription = { endpoint: string; keys: { p256dh: string; auth: string } };

const MAX_DEVICES = 10;

/** この端末で通知を受け取る。同じ端末を別の先生が使いはじめたら、送り先もその先生に移す */
export async function saveDevice(sub: Subscription): Promise<{ error?: string }> {
  const me = await requireSalonUser("SUPPORTER");
  const endpoint = String(sub?.endpoint ?? "");
  const p256dh = String(sub?.keys?.p256dh ?? "");
  const auth = String(sub?.keys?.auth ?? "");
  if (!isPushEndpoint(endpoint) || endpoint.length > 1000 || !/^[\w-]{80,100}=*$/.test(p256dh) || !/^[\w-]{16,40}=*$/.test(auth)) {
    return { error: "このブラウザでは通知を受け取れませんでした。" };
  }
  const first = (await prisma.pushDevice.count({ where: { userId: me.id } })) === 0;
  // はじめて受け取るときは、これから届くものだけを朝のまとめに入れる
  await prisma.notifySetting.upsert({ where: { userId: me.id }, create: { userId: me.id }, update: first ? { digestAt: new Date() } : {} });
  const data = { userId: me.id, p256dh, auth };
  await prisma.pushDevice.upsert({ where: { endpoint }, create: { endpoint, ...data }, update: data });
  const old = await prisma.pushDevice.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, skip: MAX_DEVICES, select: { id: true } });
  if (old.length) await prisma.pushDevice.deleteMany({ where: { id: { in: old.map((d) => d.id) } } });
  return {};
}

export async function removeDevice(endpoint: string) {
  const me = await requireSalonUser("SUPPORTER");
  await prisma.pushDevice.deleteMany({ where: { endpoint: String(endpoint), userId: me.id } });
}

export async function hasDevice(endpoint: string): Promise<boolean> {
  const me = await requireSalonUser("SUPPORTER");
  return (await prisma.pushDevice.count({ where: { endpoint: String(endpoint), userId: me.id } })) > 0;
}

/** 何を、いつ受け取るか。1つ変えるたびに保存する */
export async function savePref(key: string, value: string | boolean) {
  const me = await requireSalonUser("SUPPORTER");
  let data: Record<string, string | boolean>;
  if (key === "quietNight" && typeof value === "boolean") data = { quietNight: value };
  else if (KINDS.some((k) => k.key === key) && TIMINGS.some((t) => t.value === value)) data = { [key]: value };
  else throw new Error("設定を保存できませんでした");
  await prisma.notifySetting.upsert({ where: { userId: me.id }, create: { userId: me.id, ...data }, update: data });
}

export async function sendTest(endpoint: string): Promise<boolean> {
  const me = await requireSalonUser("SUPPORTER");
  const devices = await prisma.pushDevice.findMany({ where: { endpoint: String(endpoint), userId: me.id } });
  return sendPush(devices, { title: "通知のためしです", body: "この端末に、お知らせが届きます", url: "/s/news" }, true);
}
