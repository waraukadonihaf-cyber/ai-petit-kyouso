// 「先生の考え方」のサムネイル。言葉の分け方とデザインの選び方だけを決める。画面やDBに依存しない。
import type { ShownIdea } from "./ideas";

/** 先生が選べるデザイン。photo と image は、先生がえらんだ画像を使う */
export const THUMB_STYLES = ["blend", "tate", "big", "paper", "maru", "photo", "image"] as const;
export type ThumbStyle = (typeof THUMB_STYLES)[number];
export const THUMB_LABEL: Record<ThumbStyle, string> = {
  blend: "まざる色",
  tate: "たて書き",
  big: "大きな一言",
  paper: "明朝",
  maru: "まる",
  photo: "写真に文字",
  image: "画像だけ",
};
/** 文章だけの投稿に、自動で付けるデザイン */
const AUTO_STYLES: ThumbStyle[] = ["blend", "tate", "maru", "paper"];

export const THUMB_WORDS_MAX = 40;
const MAX_LINES = 3;
const LINE_IDEAL = 7;
const TEXT_MAX = 30;

export const needsPicture = (style: string) => style === "photo" || style === "image";
export const thumbStyle = (v: string): ThumbStyle | "" => THUMB_STYLES.find((s) => s === v) ?? "";

/** 同じタイトルなら、いつも同じデザインになるように選ぶ */
export function autoStyle(title: string): ThumbStyle {
  let n = 0;
  for (const c of title) n = (n * 31 + c.codePointAt(0)!) % 9973;
  return AUTO_STYLES[n % AUTO_STYLES.length];
}

/** 先生が入れた言葉（なければタイトル）を、絵に入る短い行に分ける */
export function thumbLines(words: string, title: string): string[] {
  const own = words.trim();
  if (own.includes("\n"))
    return own
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, MAX_LINES);
  const text = own || title.trim();
  return balance(phrases(text.length > TEXT_MAX ? `${text.slice(0, TEXT_MAX - 1)}…` : text));
}

/** 読点のあとと、ひらがなから漢字・カタカナ・数字に変わるところで区切る */
function phrases(text: string): string[] {
  const cut = text
    .replace(/([、。！？!?　\s])(?=.)/g, "$1\u0000")
    .replace(/([ぁ-ん])(?=[一-龠々ァ-ヶA-Za-z0-9０-９「『])/g, "$1\u0000")
    .split("\u0000");
  // 区切りのない長い言葉は、そのままだと小さくなりすぎるので切る
  return cut.flatMap((p) => p.match(/[^]{1,10}/gu) ?? []);
}

/** いちばん長い行がなるべく短くなるように、区切りのところで行に分ける */
function balance(parts: string[]): string[] {
  const tidy = (l: string) => l.trim().replace(/、$/, "");
  const count = Math.min(MAX_LINES, Math.ceil(parts.join("").length / LINE_IDEAL));
  let best: string[] = [];
  let bestCost = Infinity;
  const split = (from: number, lines: string[]) => {
    if (from === parts.length) {
      const cost = Math.max(0, ...lines.map((l) => l.length)) * 1000 + lines.reduce((n, l) => n + l.length ** 2, 0);
      if (cost < bestCost) [best, bestCost] = [lines, cost];
      return;
    }
    if (lines.length === count) return;
    for (let to = from + 1; to <= parts.length; to++) split(to, [...lines, tidy(parts.slice(from, to).join(""))]);
  };
  split(0, []);
  return best.filter(Boolean);
}

export type ThumbSource = Pick<ShownIdea, "kind" | "title" | "videoId" | "files" | "thumbStyle" | "thumbWords" | "thumbFileId">;

export type ThumbLook =
  | { type: "words"; style: Exclude<ThumbStyle, "image">; lines: string[]; pictureId: string }
  | { type: "picture"; fileId: string; pdf: boolean }
  | { type: "video"; videoId: string }
  | { type: "file" };

/** 何を出すかを決める。先生が選んでいなければ、動画・写真・PDFはその中身、文章は文字サムネイル */
export function thumbLook(i: ThumbSource): ThumbLook {
  const style = thumbStyle(i.thumbStyle);
  const usable = style && !(needsPicture(style) && !i.thumbFileId) ? style : "";
  if (usable === "image") return { type: "picture", fileId: i.thumbFileId, pdf: false };
  const lines = thumbLines(i.thumbWords, i.title);
  if (usable) return { type: "words", style: usable, lines, pictureId: usable === "photo" ? i.thumbFileId : "" };
  if (i.kind === "VIDEO" && i.videoId) return { type: "video", videoId: i.videoId };
  if (i.kind === "FILE") {
    const cover = i.files.find((f) => f.hasCover);
    return cover ? { type: "picture", fileId: cover.id, pdf: cover.mimeType === "application/pdf" } : { type: "file" };
  }
  return { type: "words", style: autoStyle(i.title) as Exclude<ThumbStyle, "image">, lines, pictureId: "" };
}

/** 返事の文にある「No.11」「11番」から、番号を読む */
export function numberIn(text: string): number | null {
  const half = text.replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  const m = /(?:No\.?|№|ナンバー)\s*(\d{1,3})(?!\d)/i.exec(half) ?? /(?<!\d)(\d{1,3})番(?!目)/.exec(half);
  return m ? Number(m[1]) : null;
}
