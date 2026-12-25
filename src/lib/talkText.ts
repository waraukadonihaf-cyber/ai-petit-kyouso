// 相談のやりとりを「話した日」ごとにまとめ、見出しを選ぶ小さな関数。画面やDBに依存しないので試験しやすい。
import type { Sender } from "@prisma/client";
import { jstDay } from "./platform";
import { VOICE_ONLY_TEXT } from "./voice";

export type WordMessage = { id: string; body: string; createdAt: Date; voice: { durationSec: number } | null };

const QUOTE_MAX = 60;
const VOICE_ONLY_QUOTE = "声のメッセージが届いています。";
const GREETING = /ありがとう|こんにちは|こんばんは|おはよう|はじめまして|お疲れ|おつかれ/;

/** 文字のある本文だけ（文字起こしのない音声は除く） */
function textBodies(messages: { body: string }[]): string[] {
  return messages.map((m) => m.body.trim()).filter((b) => b && b !== VOICE_ONLY_TEXT);
}

function sentences(body: string): string[] {
  return body
    .split(/(?<=[。！？!?])|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const clip = (s: string) => (s.length > QUOTE_MAX ? `${s.slice(0, QUOTE_MAX - 1)}…` : s);

/** 先生の言葉から、一文を選ぶ。あいさつやお礼は避け、受け止める言葉があれば優先する */
export function pickQuote(messages: { body: string }[]): string {
  const all = textBodies(messages).flatMap(sentences);
  if (all.length === 0) return VOICE_ONLY_QUOTE;
  const good = all.filter((s) => s.length >= 6 && s.length <= 40 && !GREETING.test(s) && !/[？?]$/.test(s));
  const pick = good.find((s) => /大丈夫|いいんです|ていい|なくていい|ません。$/.test(s)) ?? good[0] ?? all.find((s) => s.length <= QUOTE_MAX);
  return pick ?? clip(all[0]);
}

export type Talk<T> = { day: string; messages: T[] };

/**
 * 相談者が話した日ごとに分ける。先生の返事は、日をまたいで届いても、もとの話に付ける。
 * まだ何も話していないうちに届いた言葉は、届いた日にまとめる。新しい日が先、日の中は古い順。
 */
export function groupTalks<T extends { sender: Sender; createdAt: Date }>(oldestFirst: T[]): Talk<T>[] {
  const talks: Talk<T>[] = [];
  let spoken = false;
  for (const m of oldestFirst) {
    const day = jstDay(m.createdAt);
    const last = talks.at(-1);
    const joins = last && (last.day === day || (m.sender !== "CLIENT" && spoken));
    if (joins) last.messages.push(m);
    else talks.push({ day, messages: [m] });
    if (m.sender === "CLIENT") spoken = true;
  }
  return talks.reverse();
}

/** AIの要約が無いときの見出し。相談者が書いた最初の一文（あいさつだけの文は飛ばす） */
export function firstWords(messages: { sender: Sender; body: string }[]): string {
  const mine = textBodies(messages.filter((m) => m.sender === "CLIENT")).flatMap(sentences);
  if (mine.length === 0) return pickQuote(messages);
  return clip(mine.find((s) => !(GREETING.test(s) && s.length <= 15)) ?? mine[0]);
}

/** どのやりとりから作った要約か。1通増えると変わる */
export function sourceKey(messages: { id: string }[]): string {
  return `${messages.length}:${messages[messages.length - 1]?.id ?? ""}`;
}

/** 要約してよい話か。先生の返事が届いていて、きょうの話ではないもの（話の途中で何度も作らない） */
export function readyToSummarize(messages: { sender: Sender; createdAt: Date }[], today: string): boolean {
  const last = messages.at(-1);
  return (
    Boolean(last && jstDay(last.createdAt) < today) &&
    messages.some((m) => m.sender === "CLIENT") &&
    messages.some((m) => m.sender === "SUPPORTER" || m.sender === "AI")
  );
}

export function dayParts(day: string): { year: number; month: number; date: number; weekday: string } {
  const [y, m, d] = day.split("-").map(Number);
  return { year: y, month: m, date: d, weekday: "日月火水木金土"[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] };
}

/** 相談の画面の、日付の区切り */
export function dayLabel(day: string, today: string): string {
  const ago = Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000);
  if (ago === 0) return "今日";
  if (ago === 1) return "昨日";
  const p = dayParts(day);
  return `${day.slice(0, 4) === today.slice(0, 4) ? "" : `${p.year}年`}${p.month}月${p.date}日（${p.weekday}）`;
}
