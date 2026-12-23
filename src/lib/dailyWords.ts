// 先生から届いた言葉を、日ごとにまとめるための小さな関数。画面やDBに依存しないので試験しやすい。
import { jstDay } from "./platform";
import { VOICE_ONLY_TEXT } from "./voice";

export type WordMessage = { id: string; body: string; createdAt: Date; voice: { durationSec: number } | null };

/** これより短い日は、要約しても元の文とほとんど変わらないので、AIに頼まない */
export const DIGEST_MIN_CHARS = 80;
const QUOTE_MAX = 60;
const VOICE_ONLY_QUOTE = "声のメッセージが届いています。";

/** 文字のある本文だけ（文字起こしのない音声は除く） */
export function textBodies(messages: { body: string }[]): string[] {
  return messages.map((m) => m.body.trim()).filter((b) => b && b !== VOICE_ONLY_TEXT);
}

export function needsSummary(messages: { body: string }[]): boolean {
  return textBodies(messages).join("").length >= DIGEST_MIN_CHARS;
}

/** どのメッセージから作ったまとめか。1通増えると変わる */
export function sourceKey(messages: { id: string }[]): string {
  return `${messages.length}:${messages[messages.length - 1]?.id ?? ""}`;
}

function sentences(body: string): string[] {
  return body
    .split(/(?<=[。！？!?])|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** AIが選んだ一文が、本当に届いたメッセージの中にそのままあるときだけ使う */
export function verbatim(quote: string, messages: { body: string }[]): string | null {
  const q = quote.trim().replace(/^「([^「」]*)」$/, "$1");
  return q.length >= 4 && q.length <= QUOTE_MAX && textBodies(messages).some((b) => b.includes(q)) ? q : null;
}

/** AIを使わずに、その日の一文を選ぶ。あいさつやお礼は避け、受け止める言葉があれば優先する */
export function pickQuote(messages: { body: string }[]): string {
  const all = textBodies(messages).flatMap(sentences);
  if (all.length === 0) return VOICE_ONLY_QUOTE;
  const greeting = /ありがとう|こんにちは|こんばんは|おはよう|はじめまして|お疲れ|おつかれ/;
  const good = all.filter((s) => s.length >= 6 && s.length <= 40 && !greeting.test(s) && !/[？?]$/.test(s));
  const pick = good.find((s) => /大丈夫|いいんです|ていい|なくていい|ません。$/.test(s)) ?? good[0] ?? all.find((s) => s.length <= QUOTE_MAX);
  return pick ?? `${all[0].slice(0, QUOTE_MAX - 1)}…`;
}

export type WordDay<T> = { day: string; messages: T[] };

/** 日本時間の日ごとに分ける。新しい日が先、日の中は古い順 */
export function groupByDay<T extends { createdAt: Date }>(messages: T[]): WordDay<T>[] {
  const days = new Map<string, T[]>();
  for (const m of [...messages].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())) {
    const day = jstDay(m.createdAt);
    const list = days.get(day);
    if (list) list.push(m);
    else days.set(day, [m]);
  }
  return [...days].map(([day, list]) => ({ day, messages: list })).sort((a, b) => (a.day < b.day ? 1 : -1));
}

/** 「メッセージ1通、声1通」 */
export function countLabel(messages: { voice: unknown }[]): string {
  const voice = messages.filter((m) => m.voice).length;
  const text = messages.length - voice;
  return [text ? `メッセージ${text}通` : "", voice ? `声${voice}通` : ""].filter(Boolean).join("、");
}

/** "2026-12-23" の始まりと終わり（日本時間）。実在しない日付は null */
export function dayRange(day: string): { gte: Date; lt: Date } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const gte = new Date(`${day}T00:00:00+09:00`);
  if (Number.isNaN(gte.getTime()) || jstDay(gte) !== day) return null;
  return { gte, lt: new Date(gte.getTime() + 24 * 60 * 60 * 1000) };
}

export function dayParts(day: string): { month: number; date: number; weekday: string } {
  const [y, m, d] = day.split("-").map(Number);
  return { month: m, date: d, weekday: `${"日月火水木金土"[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}曜日` };
}
