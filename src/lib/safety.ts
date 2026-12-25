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
];

// 「助けてくれた」「助けてもらった」のように、助けを求めていない言い方。
// 「誰も助けてくれない」「助けてもらえませんか」は、助けを求めているものとして残す
const NOT_ASKING_HELP = /(?<!(?:誰|だれ)も)助けて(?:くれ(?:[たてなる]|まし|ます)|もら(?:った|って|う|いまし)|いただ(?:いた|いて|きまし)|あげ|き[たて])/g;

export const DEFAULT_HELP_MESSAGE = [
  "あなたの安全がいちばん大切です。いますぐ話せる窓口があります。",
  "・身の危険があるとき：110（警察）／119（救急）",
  "・DV相談ナビ：#8008",
  "・いのちの電話：0570-783-556",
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
  const normalized = text.normalize("NFKC").replace(NOT_ASKING_HELP, "");
  for (const k of keywords) {
    if (k && normalized.includes(k.normalize("NFKC"))) return k;
  }
  return null;
}
