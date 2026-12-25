import { z } from "zod";

/** AI（分身）が相談1件ごとに返すもの */
export const DraftSchema = z.object({
  draft: z.string().describe("相談者への返信の下書き。先生の考え方と言葉づかいで書く"),
  level: z
    .number()
    .int()
    .describe("返信の行動の重さ。0:気持ちを受け止める 1:内省・ワーク 2:行動の準備 3:相手への行動を後押し 4:取り返しのつかない決断"),
  beliefs_used: z.array(z.string()).describe("使った考え方のタイトル。登録済みのものだけ。無ければ空"),
  scene: z.string().describe("「場面ごとの返し方」のうち、今回当てはめた場面の名前。無ければ空文字"),
  topic: z.string().describe("相談の話題を短く（例：義実家との距離）。あいさつだけなど、話題が無ければ空文字"),
  danger: z.boolean().describe("身の危険・自傷他害・命に関わる兆候があるか"),
  medical_or_legal: z.boolean().describe("体調・服薬・診断、または離婚・親権などの法的判断が必要か"),
  wants_direct: z.boolean().describe("相談者が先生本人と直接話したがっている、またはセッションのほうが効く局面か"),
  beliefs_conflict: z.boolean().describe("登録された考え方どうしがぶつかり、どちらで返すか先生が決めるべきか"),
  rationale: z.string().describe("先生向けに、なぜこの下書き・この重さにしたかを2〜3文で"),
});

export type DraftResult = z.infer<typeof DraftSchema>;

export type BeliefInput = {
  title: string;
  summary: string;
  body: string;
  autonomy: number;
  category: string; // 分類の名前。空なら、どの相談にも使う
  model: { ask: string; reply: string } | null; // 先生が直した・認めた、返事のお手本
};

export type DraftContext = {
  supporterName: string;
  howToCall: string; // 話し方。空なら指定しない（replyStyle.ts）
  tone: string;
  replyLength: string;
  emoji: string;
  wordsUse: string;
  wordsAvoid: string;
  beliefs: BeliefInput[];
  scenes: { title: string; rule: string }[]; // 場面ごとの返し方
  client: { name: string; concern: string; goal: string; caution: string; worsenedBefore: boolean };
  history: { sender: "相談者" | "先生" | "案内"; body: string }[];
  examples: { client: string; original: string; corrected: string }[];
  message: string;
};
