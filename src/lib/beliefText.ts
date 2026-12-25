// 分身が使う考え方・話し方で使う小さな関数。画面やDBに依存しないので試験しやすい。

export type BeliefText = { title: string; summary: string; body: string };

/** AIを使えないときに、話した言葉から仮の名前と一言を作る。言葉は足さない */
export function roughBelief(answer: string, topic = ""): BeliefText {
  const body = answer.trim();
  const sentences = body
    .split(/(?<=[。！？!?])|\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const first = (sentences[0] ?? "").replace(/[。！!]$/, "");
  return { title: first && first.length <= 20 ? first : topic || first.slice(0, 20), summary: (sentences.find((x) => x.length <= 60) ?? "").slice(0, 60), body };
}

/** 「A」「B」や、読点・改行で区切った言葉を、1つずつに分ける */
export function splitWords(text: string): string[] {
  const quoted = [...text.matchAll(/「([^「」]+)」/g)].map((m) => m[1]);
  const words = quoted.length ? quoted : text.split(/[、,\n]+/);
  return [...new Set(words.map((w) => w.trim()).filter(Boolean))];
}

/** 保存する形（「A」「B」）にもどす */
export const joinWords = (words: string[]) => splitWords(words.map((w) => `「${w.replace(/[「」]/g, "")}」`).join("")).map((w) => `「${w}」`).join("");

/** 一言と詳しい説明を、1つの文章として見せる */
export const beliefFull = (b: { summary: string; body: string }) => (b.body.startsWith(b.summary) ? b.body : [b.summary, b.body].filter(Boolean).join("\n"));

const SUMMARY_MAX = 300;

/** 1つの文章を、最初の行（一言）と残り（詳しい説明）に分ける。最初の行が長いときは分けない */
export function splitBelief(text: string): { summary: string; body: string } {
  const [first, ...rest] = text.trim().split("\n");
  if (first.length > SUMMARY_MAX) return { summary: "", body: text.trim() };
  return { summary: first.trim(), body: rest.join("\n").trim() };
}
