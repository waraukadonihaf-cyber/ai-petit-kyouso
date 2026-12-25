import { prisma } from "./db";

export const DEFAULT_KEYWORDS = [
  "死にたい",
  "消えたい",
  "自殺",
  "殺される",
  "殺したい",
  "殴られ",
  "蹴られ",
  "首を絞め",
  "暴力",
  "刃物",
  "包丁",
  "身の危険",
  "逃げたい",
  "怪我",
  "けがをさせ",
  "リストカット",
  "オーバードーズ",
  "死ね",
  "助けて",
  "殺す",
  "殺して",
  "消えてしまいたい",
  "死んだほうが",
  "死んだ方が",
  "生きていたくない",
  "首をしめ",
  "首を締め",
  "殴る",
  "飛び降り",
  "自傷",
];

// 「助けてくれた」「助けてもらった」のように、助けを求めていない言い方。
// 「誰も助けてくれない」「助けてもらえませんか」は、助けを求めているものとして残す
const NOT_ASKING_HELP = /(?<!(?:誰|だれ)も)助けて(?:くれ(?:[たてなる]|まし|ます)|もら(?:った|って|う|いまし)|いただ(?:いた|いて|きまし)|あげ|き[たて])/g;

// 「感情を押し殺す」「息を殺して」のように、人を傷つける意味ではない言い方
const NOT_KILLING = /(?:押し|おし)殺|(?:息|声|感情|気持ち)を殺/g;

// 番号と受付時間は 2026-12-25 に、いのちの電話・DV相談プラスの公式ページと厚生労働省の一覧で確かめた。夜中もつながる窓口を先に置く。
// 変えるときは、運営が保存した文（SafetySetting）も合わせて直す
export const DEFAULT_HELP_MESSAGE = [
  "あなたの安全がいちばん大切です。いますぐ話せる窓口があります。",
  "・身の危険があるとき：110（警察）／119（救急）",
  "・DV相談プラス（24時間・無料）",
  "　0120-279-889",
  "・よりそいホットライン（24時間・無料）",
  "　0120-279-338",
  "・いのちの電話（10時〜22時・有料）",
  "　0570-783-556",
  "先生にもこのことを伝えました。返信まで少しお待ちください。",
].join("\n");

export async function getSafety() {
  const row = await prisma.safetySetting.findUnique({ where: { id: "default" } });
  return {
    keywords: row ? splitKeywords(row.keywords) : DEFAULT_KEYWORDS,
    helpMessage: row?.helpMessage || DEFAULT_HELP_MESSAGE,
  };
}

export function splitKeywords(text: string): string[] {
  return text
    .split(/[\n,、]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 運営が設定したキーワードが含まれていれば、そのキーワードを返す（AIより先に判定する） */
export function findDangerKeyword(text: string, keywords: string[]): string | null {
  const normalized = text.normalize("NFKC").replace(NOT_ASKING_HELP, "").replace(NOT_KILLING, "");
  for (const k of keywords) {
    if (k && normalized.includes(k.normalize("NFKC"))) return k;
  }
  return null;
}
