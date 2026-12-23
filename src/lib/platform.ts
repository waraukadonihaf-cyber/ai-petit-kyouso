// 最終プラットフォーム（かんたん版）で使う小さな関数。画面やDBに依存しないので試験しやすい。
import { DAY_MS } from "./time";

/** 悩みのカテゴリー（トップページの「悩みから探す」） */
export const CATEGORIES: { name: string; hint: string }[] = [
  { name: "夫婦関係・不倫", hint: "夫の不倫、すれ違い、再構築" },
  { name: "モラハラ", hint: "言い返せない、離れたい" },
  { name: "子育て", hint: "イヤイヤ期、思春期の悩み" },
  { name: "恋愛・婚活", hint: "出会い、結婚の決断" },
  { name: "仕事・キャリア", hint: "復職、転職、人間関係" },
  { name: "経営・起業", hint: "ひとり起業、小さな会社" },
  { name: "心と習慣", hint: "自己肯定感、毎日の整え方" },
  { name: "占い・暦", hint: "節目の過ごし方、自分を知る" },
];

export const DEFAULT_WORD = "ひとりで抱えなくて大丈夫。";
export const DEFAULT_WORK = "いま感じていることを、三行だけ書き出してみましょう。";

export const POPULAR_WORDS = ["夫の不倫", "モラハラ", "イヤイヤ期", "産後の夫婦関係"];

export const MOODS: { value: number; label: string }[] = [
  { value: 1, label: "しんどい" },
  { value: 2, label: "ゆれている" },
  { value: 3, label: "ふつう" },
  { value: 4, label: "すこし楽" },
  { value: 5, label: "おだやか" },
];

export const EVENT_KINDS: Record<string, string> = {
  ROUNDTABLE: "座談会・イベント",
  SESSION: "個別セッション",
};

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 日本時間の日付（YYYY-MM-DD） */
export function jstDay(d: Date | number): string {
  const t = typeof d === "number" ? d : d.getTime();
  return new Date(t + JST_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * ワークの継続日数。今日（まだ書いていなければ昨日）から、さかのぼって毎日書いている日数。
 * days は日本時間の日付の一覧（順不同・重複可）。
 */
export function workStreak(days: string[], today: string): number {
  const set = new Set(days);
  const toTime = (day: string) => Date.parse(`${day}T00:00:00Z`);
  let cursor = toTime(today);
  if (!set.has(today)) cursor -= DAY_MS;
  let n = 0;
  while (set.has(new Date(cursor).toISOString().slice(0, 10))) {
    n++;
    cursor -= DAY_MS;
  }
  return n;
}

/** <input type="datetime-local"> の値（日本時間として入力されたもの）を Date にする。不正なら null */
export function parseJstLocal(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+09:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** 残りの席。上限なしなら null */
export function seatsLeft(capacity: number, joined: number): number | null {
  if (capacity <= 0) return null;
  return Math.max(0, capacity - joined);
}

/** 日時を「12/20（土）20:00」の形で */
export function fmtEventDate(d: Date): string {
  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("month")}/${get("day")}（${get("weekday")}）${get("hour")}:${get("minute")}`;
}

/** トップページの検索。名前・カテゴリー・一文・紹介文のどれかに、言葉のすべてが含まれるものを残す */
export function matchSalon(
  salon: { name: string; supporterName: string; category: string; catchphrase: string; intro: string },
  query: string,
): boolean {
  const words = query.trim().split(/[\s　]+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = [salon.name, salon.supporterName, salon.category, salon.catchphrase, salon.intro].join(" ");
  return words.every((w) => text.includes(w) || salon.category.includes(w) || relatedCategory(w) === salon.category);
}

/** 「夫の不倫」→「夫婦関係・不倫」のように、よくある言葉をカテゴリーに寄せる */
function relatedCategory(word: string): string | null {
  for (const c of CATEGORIES) {
    const keys = [c.name, ...c.name.split("・"), ...c.hint.split("、")];
    if (keys.some((k) => k && (word.includes(k) || k.includes(word)))) return c.name;
  }
  if (/不倫|浮気|夫|妻|離婚|再構築/.test(word)) return "夫婦関係・不倫";
  if (/産後|育児|子ども|子供/.test(word)) return "子育て";
  return null;
}

/**
 * この1週間の気持ちの変化。いちばん楽になった人を1人だけ返す（だれも楽になっていなければ null）。
 * entries は1人分ずつ、古い順に並べた気持ち（1〜5）。
 */
export function biggestLift<T extends { moods: number[] }>(people: T[]): (T & { from: string; to: string }) | null {
  const label = (v: number) => MOODS.find((m) => m.value === v)?.label ?? "";
  const lift = (p: T) => p.moods[p.moods.length - 1] - p.moods[0];
  const best = people.filter((p) => p.moods.length >= 2 && lift(p) > 0).sort((a, b) => lift(b) - lift(a))[0];
  return best ? { ...best, from: label(best.moods[0]), to: label(best.moods[best.moods.length - 1]) } : null;
}

/** 分身の下書きを、声で話すときのヒント（短い文の一覧）にする */
export function hintLines(draft: string, max = 4): string[] {
  return draft
    .split(/(?<=[。！？!?])|\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);
}
