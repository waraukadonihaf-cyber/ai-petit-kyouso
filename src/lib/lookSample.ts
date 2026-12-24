import type { Sender } from "@prisma/client";
import { prisma } from "./db";
import type { WordMessage } from "./dailyWords";
import { DEFAULT_WORK, jstDay } from "./platform";
import { now } from "./time";

/**
 * 先生が「相談者の画面を見る」ときの、見本の人。
 * 本当の相談者の記録は、ここでは一切読まない。サロンの設定・考え方・予定だけが本物。
 */
export const SAMPLE_CLIENT = { id: "sample", name: "見本", diagnosis: null };

const HOUR = 60 * 60 * 1000;
const at = (daysBefore: number, jstHour: number) => new Date(Date.parse(`${jstDay(now() - daysBefore * 24 * HOUR)}T00:00:00+09:00`) + jstHour * HOUR);

type SampleMessage = WordMessage & { sender: Sender };

export function sampleMessages(): SampleMessage[] {
  const rows: [Sender, number, number, string][] = [
    ["CLIENT", 5, 21, "最近、夜になると考えごとが止まりません。"],
    ["SUPPORTER", 4, 9, "話してくれてありがとう。夜は、答えを出さなくていい時間です。気になることを紙に一行だけ書いて、続きは明日の自分にわたしましょう。"],
    ["CLIENT", 2, 20, "書いてみたら、少し眠れました。でも、昼間もモヤモヤします。"],
    ["SUPPORTER", 1, 10, "書いてみたんですね。モヤモヤは、すぐに消さなくて大丈夫。まずは、今日できたことを一つだけ数えてみませんか。"],
    ["CLIENT", 0, 0, "今日は、お昼をゆっくり食べられました。"],
  ];
  return rows.map(([sender, d, h, body], i) => ({ id: `sample-${i}`, sender, body, createdAt: at(d, h), voice: null }));
}

export const isReply = (m: { sender: Sender }) => m.sender === "SUPPORTER" || m.sender === "AI";

export function sampleWorks(prompt: string) {
  const rows: [number, number, string, string][] = [
    [1, 4, "お昼に、好きなパンを食べた。", "自分のための時間、とれましたね。"],
    [2, 3, "いつもより早く布団に入った。", ""],
    [3, 2, "何もできなかったけれど、顔は洗えた。", "それで十分です。"],
  ];
  return rows.map(([d, mood, body, reply]) => ({ day: jstDay(at(d, 12)), prompt: prompt || DEFAULT_WORK, body, mood, reply, createdAt: at(d, 12) }));
}

export function lookSalon(salonId: string) {
  return prisma.salon.findUniqueOrThrow({ where: { id: salonId }, include: { photo: { select: { updatedAt: true } } } });
}

/** これからの予定。申し込みは人数だけに使い、だれが申し込んだかは出さない */
export function lookEvents(salonId: string, take?: number) {
  return prisma.event.findMany({
    where: { salonId, cancelledAt: null, startsAt: { gt: new Date() } },
    include: { entries: { select: { clientId: true } } },
    orderBy: { startsAt: "asc" },
    take,
  });
}
