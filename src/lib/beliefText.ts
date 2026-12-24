// 分身に教える考え方・話し方で使う小さな関数。画面やDBに依存しないので試験しやすい。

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

/** 話し方の画面に出す、分身の話し方の例 */
export function styleSample(howToCall: string, words: string[], name = "さくら"): string {
  const said = words.length ? words.slice(0, 3) : ["話してくれてありがとう", "まずは一つだけ、一緒にやってみましょう"];
  return `${howToCall.replace("〇〇", name)}、${said.map((w) => (/[。！？!?]$/.test(w) ? w : `${w}。`)).join("")}`;
}
