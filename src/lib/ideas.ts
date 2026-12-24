// 相談者に見せる「先生の考え方」で使う小さな関数。画面やDBに依存しないので試験しやすい。
import { DAY_MS } from "./time";

export type IdeaKind = "VIDEO" | "TEXT" | "FILE";
export const KIND_LABEL: Record<IdeaKind, string> = { TEXT: "文章", VIDEO: "動画", FILE: "資料" };

export function ideaKind(value: unknown): IdeaKind {
  return value === "VIDEO" || value === "FILE" ? value : "TEXT";
}

/** 画面に出すときの、ファイルの情報（中身はのぞく） */
export type ShownFile = { id: string; name: string; mimeType: string; pages: number; hasCover: boolean };

/** 相談者の画面に出すときの1つ分 */
export type ShownIdea = { id: string; kind: IdeaKind; title: string; videoId: string; point: string; body: string; files: ShownFile[] };

/** 先生が書きかえられる中身 */
export type IdeaContent = { title: string; videoId: string; point: string; body: string; categoryId: string | null; fileIds: string[] };

export const FILE_MAX_BYTES = 10 * 1024 * 1024;
export const FILE_MAX_COUNT = 5;
export const PDF = "application/pdf";
export const fileSrc = (id: string) => `/api/idea-file/${id}`;
export const isPdf = (data: Uint8Array) => new TextDecoder("latin1").decode(data.subarray(0, 1024)).includes("%PDF-");

/** 相談者に見せられる形になっているか。足りないものがあれば、先生への案内を返す */
export function ideaProblem(kind: IdeaKind, c: Pick<IdeaContent, "title" | "videoId" | "body" | "fileIds">): string | null {
  if (kind === "VIDEO" && !c.videoId) return "YouTubeの動画のリンクを貼ってください。YouTubeの「共有」からコピーできます。";
  if (kind === "FILE" && c.fileIds.length === 0) return "PDFか写真をえらんでください。";
  if (!c.title) return "タイトルを入れてください。";
  if (kind === "TEXT" && !c.body) return "相談者に見せる文章を書いてください。";
  return null;
}

export function sameContent(a: IdeaContent, b: IdeaContent): boolean {
  return (
    a.title === b.title &&
    a.videoId === b.videoId &&
    a.point === b.point &&
    a.body === b.body &&
    a.categoryId === b.categoryId &&
    a.fileIds.join() === b.fileIds.join()
  );
}

/** 直しかけの内容（DBのJSON）を読む。形が合わなければ null */
export function readPending(json: unknown): IdeaContent | null {
  if (!json || typeof json !== "object") return null;
  const j = json as Record<string, unknown>;
  const text = (k: string) => (typeof j[k] === "string" ? (j[k] as string) : "");
  return {
    title: text("title"),
    videoId: text("videoId"),
    point: text("point"),
    body: text("body"),
    categoryId: text("categoryId") || null,
    fileIds: Array.isArray(j.fileIds) ? j.fileIds.filter((x): x is string => typeof x === "string") : [],
  };
}

/** 「文章・2分で読める」「資料・PDF 2ページ」のような、種類の説明 */
export function kindNote(idea: Pick<ShownIdea, "kind" | "body" | "files">): string {
  if (idea.kind === "TEXT") return `文章・${readMinutes(idea.body)}分で読める`;
  if (idea.kind === "VIDEO") return "動画";
  const first = idea.files[0];
  if (!first) return "資料";
  if (idea.files.length > 1) return `資料・${idea.files.length}点`;
  return first.mimeType === PDF ? `資料・PDF${first.pages ? ` ${first.pages}ページ` : ""}` : "資料・写真";
}

/** 相談者の一覧の並び。「いちばん上に出す」ものが先、あとは新しい順 */
export function listOrder<T extends { pinnedAt: Date | null; publishedAt: Date | null }>(items: T[]): T[] {
  const t = (d: Date | null) => d?.getTime() ?? 0;
  return [...items].sort((a, b) => t(b.pinnedAt) - t(a.pinnedAt) || t(b.publishedAt) - t(a.publishedAt));
}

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
  return `「${idea.title}」を${idea.kind === "TEXT" ? "読んで" : "見て"}思ったこと：\n`;
}
