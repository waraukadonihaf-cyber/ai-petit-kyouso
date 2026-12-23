// 相談者に見せる「先生の考え方」で使う小さな関数。画面やDBに依存しないので試験しやすい。
import { DAY_MS } from "./time";

export type IdeaKind = "VIDEO" | "TEXT";

const YOUTUBE_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "www.youtube-nocookie.com"];

/** YouTubeのリンクから動画IDを取り出す。YouTubeの動画でなければ null */
export function youtubeId(link: string): string | null {
  const text = link.trim();
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const path = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined;
  if (url.hostname === "youtu.be") id = path[0];
  else if (YOUTUBE_HOSTS.includes(url.hostname)) {
    id = ["shorts", "live", "embed"].includes(path[0]) ? path[1] : path[0] === "watch" ? url.searchParams.get("v") : null;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

export const youtubeLink = (id: string) => `https://youtu.be/${id}`;
export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`;

/** 読むのにかかる分（1分に500文字）。1分未満は1分にする */
export function readMinutes(body: string): number {
  return Math.max(1, Math.round(body.replace(/\s/g, "").length / 500));
}

/** 載せてから7日間は「新しい」 */
export function isNew(publishedAt: Date, now = Date.now()): boolean {
  return now - publishedAt.getTime() < 7 * DAY_MS;
}

/** ホームに出す1つ。新しいものがあればそれを、なければ日替わりで選ぶ（items は新しい順） */
export function pickForToday<T extends { publishedAt: Date | null }>(items: T[], today: string, now = Date.now()): T | null {
  const newest = items[0];
  if (!newest) return null;
  if (newest.publishedAt && isNew(newest.publishedAt, now)) return newest;
  return items[Math.floor(Date.parse(`${today}T00:00:00Z`) / DAY_MS) % items.length];
}

/** 「見て思ったことを話す」から相談を開いたときの、書き出し */
export function talkAbout(idea: { kind: string; title: string }): string {
  return `「${idea.title}」を${idea.kind === "VIDEO" ? "見て" : "読んで"}思ったこと：\n`;
}
