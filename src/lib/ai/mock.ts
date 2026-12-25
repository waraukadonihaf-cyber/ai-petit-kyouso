import { callName } from "@/lib/persona";
import type { DraftContext, DraftResult, HelpAsk } from "./types";

// APIキーが無いときに使う、決まったルールで動く仮のAI。
// 本物のAIと同じ形の結果を返すので、すべての画面と判断ルールを試せる。

const TOPICS: [RegExp, string][] = [
  [/義実家|義母|義父|姑/, "義実家との距離"],
  [/子ども|子供|息子|娘/, "子どもへの影響"],
  [/お金|生活費|家計|貯金/, "お金の管理"],
  [/不倫|浮気/, "夫の不倫"],
  [/離婚|別居/, "離婚・別居の迷い"],
  [/話し合い|切り出/, "話し合いの切り出し方"],
  [/言い返/, "言い返してしまう"],
  [/無視|口をきいて/, "無視される"],
  [/責め/, "自分を責めてしまう"],
];

function bigrams(text: string): Set<string> {
  const s = text.replace(/[\s、。！？!?「」（）()・…]/g, "");
  const out = new Set<string>();
  for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
  return out;
}

function pickBelief(message: string, ctx: DraftContext) {
  const m = bigrams(message);
  let best: { title: string; summary: string; score: number } | null = null;
  for (const b of ctx.beliefs) {
    const words = bigrams(`${b.title} ${b.summary} ${b.body}`);
    let score = 0;
    for (const w of words) if (m.has(w)) score++;
    if (score >= 2 && (!best || score > best.score)) best = { title: b.title, summary: b.summary, score };
  }
  return best;
}

/** 補助の画面から頼まれたときの、仮の文 */
function helped(help: HelpAsk, call: string, middle: string): string {
  if (help.change === "short") return help.current.split(/(?<=[。！？!?])/).slice(0, 2).join("").trim();
  if (help.change === "soft") return `${help.current.trim()} 無理のないところからで、大丈夫ですよ。`;
  const wish = help.wish && `${help.wish.replace(/[。\s]+$/, "")}。`;
  if (help.change === "other") return `${call}、${wish || "あのあと、どうしているかなと思っていました。"}また、いつでも話してくださいね。`;
  return help.extra ? `${call}、その後いかがですか。${wish}返事は、書けるときで大丈夫です。` : `${call}、話してくれてありがとう。${wish || middle} 焦らなくて大丈夫です。`;
}

export function mockDraft(ctx: DraftContext): DraftResult {
  const text = ctx.message.normalize("NFKC");
  const topic = TOPICS.find(([re]) => re.test(text))?.[1] ?? (text.trim().length > 8 ? text.slice(0, 15) : "");

  let level = 0;
  if (/離婚|別居|家を出/.test(text)) level = 4;
  else if (/話し合い|切り出|伝えたい|言うべき|問い詰|謝らせ/.test(text)) level = 3;
  else if (/どうすれば|準備|方法|どう伝え/.test(text)) level = 2;
  else if (/書いて|気持ち|整理|モヤモヤ/.test(text)) level = 1;

  const belief = pickBelief(text, ctx);
  const call = callName(ctx.persona, ctx.client.name);

  const middle = belief
    ? `「${belief.title}」という考え方で一緒に見てみませんか。${belief.summary}`
    : "いま感じていることを、まずはそのまま三行くらいで書き出してみませんか。";

  return {
    draft: ctx.help ? helped(ctx.help, call, middle) : `${call}、話してくれてありがとう。${middle} 焦らなくて大丈夫です。一緒に考えていきましょう。`,
    level,
    beliefs_used: belief ? [belief.title] : [],
    small_talk: /^(おはよう|こんにちは|こんばんは|ありがとう)/.test(text.trim()) && text.trim().length <= 30,
    topic,
    danger: false,
    medical_or_legal: /薬|病院|診断|うつ|親権|慰謝料|弁護士|調停/.test(text),
    wants_direct: /直接|先生と話|先生に聞きたい|会いたい|セッション|電話で/.test(text),
    beliefs_conflict: false,
    rationale: belief
      ? `「${belief.title}」が当てはまると判断しました（仮のAIによる判定）。`
      : "当てはまる考え方が見つかりませんでした（仮のAIによる判定）。",
  };
}
