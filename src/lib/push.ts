import { WebPushError, generateVAPIDKeys, sendNotification } from "web-push";
import type { PushDevice } from "@prisma/client";
import { after } from "next/server";
import { prisma } from "./db";
import { baseUrl } from "./auth";
import { DEFAULT_PREFS, NOW_TEXT, goesToMorning, kindOf, morningDue, morningText, sendsNow, type NotifyKind, type PushText } from "./notifyRules";

/** 通知の鍵。なければ1組だけ作る（同時に作ろうとしても、先に入ったほうを使う） */
export async function pushKey() {
  const found = await prisma.pushKey.findUnique({ where: { id: "default" } });
  if (found) return found;
  await prisma.pushKey.createMany({ data: [{ id: "default", ...generateVAPIDKeys() }], skipDuplicates: true });
  return prisma.pushKey.findUniqueOrThrow({ where: { id: "default" } });
}

/** 端末へ送る。使われなくなった端末は消す。1台でも届けば true */
export async function sendPush(devices: PushDevice[], text: PushText, urgent = false): Promise<boolean> {
  if (devices.length === 0) return false;
  const key = await pushKey();
  const url = baseUrl();
  const results = await Promise.all(
    devices.map(async (d) => {
      try {
        await sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify(text), {
          vapidDetails: {
            subject: url.startsWith("https://") ? url : "mailto:local@example.com",
            publicKey: key.publicKey,
            privateKey: key.privateKey,
          },
          TTL: 12 * 60 * 60,
          urgency: urgent ? "high" : "normal",
          timeout: 10_000,
        });
        return true;
      } catch (err) {
        if (err instanceof WebPushError && (err.statusCode === 404 || err.statusCode === 410)) {
          await prisma.pushDevice.deleteMany({ where: { id: d.id } });
        } else {
          console.error("[push] 通知を送れませんでした", err instanceof WebPushError ? err.statusCode : err);
        }
        return false;
      }
    }),
  );
  return results.some(Boolean);
}

async function notifySupporters(salonId: string, kind: NotifyKind, at: Date) {
  const people = await prisma.user.findMany({
    where: { salonId, role: "SUPPORTER", pushDevices: { some: {} } },
    include: { pushDevices: true, notifySetting: true },
  });
  for (const p of people) {
    if (sendsNow(p.notifySetting ?? DEFAULT_PREFS, kind, at)) await sendPush(p.pushDevices, NOW_TEXT[kind], kind === "caution");
  }
}

/** 相談者の画面を待たせずに、先生へ知らせる。失敗しても相談の受け付けには影響しない */
export function notifySupportersLater(salonId: string, kind: NotifyKind) {
  const at = new Date();
  after(async () => {
    try {
      await notifySupporters(salonId, kind, at);
    } catch (err) {
      console.error("[push] 先生に知らせられませんでした", err);
    }
  });
}

/** 朝8時のまとめ。1分ごとに呼ばれ、その日にまだ送っていない人にだけ送る */
export async function sendMorningDigests(at = new Date()) {
  const morning = morningDue(at);
  if (!morning) return;
  const settings = await prisma.notifySetting.findMany({
    where: { digestAt: { lt: morning }, user: { role: "SUPPORTER", salonId: { not: null }, pushDevices: { some: {} } } },
    include: { user: { include: { pushDevices: true } } },
  });
  for (const s of settings) {
    // 先に「送った」にできたときだけ送る（サーバーが2台動いていても二重に送らない）
    const claimed = await prisma.notifySetting.updateMany({ where: { userId: s.userId, digestAt: s.digestAt }, data: { digestAt: at } });
    if (claimed.count !== 1) continue;
    const salonId = s.user.salonId!;
    const createdAt = { gt: s.digestAt, lte: at };
    const [holds, works, entries] = await Promise.all([
      prisma.holdItem.findMany({ where: { salonId, status: "PENDING", createdAt }, select: { reason: true, createdAt: true } }),
      prisma.workEntry.findMany({ where: { salonId, reply: "", createdAt }, select: { createdAt: true } }),
      prisma.eventEntry.findMany({ where: { event: { salonId, cancelledAt: null }, createdAt }, select: { createdAt: true } }),
    ]);
    const counts: Record<NotifyKind, number> = { caution: 0, direct: 0, consult: 0, event: 0, work: 0 };
    const add = (kind: NotifyKind, when: Date) => {
      if (goesToMorning(s, kind, when)) counts[kind]++;
    };
    holds.forEach((h) => add(kindOf(h.reason), h.createdAt));
    works.forEach((w) => add("work", w.createdAt));
    entries.forEach((e) => add("event", e.createdAt));
    const text = morningText(counts);
    if (text) await sendPush(s.user.pushDevices, text);
  }
}
