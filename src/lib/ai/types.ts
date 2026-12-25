import { z } from "zod";

/** AI（分身）が相談1件ごとに返すもの */
export const DraftSchema = z.object({
  draft: z.string().describe("相談者への返信の下書き。先生の考え方と言葉づかいで書く"),
  level: z
    .number()
    .int()
    .describe("返信の行動の重さ。0:気持ちを受け止める 1:内省・ワーク 2:行動の準備 3:相手への行動を後押し 4:取り返しのつかない決断"),
  beliefs_used: z.array(z.string()).describe("使った考え方のタイトル。登録済みのものだけ。無ければ空"),
  beliefs_fit: z.array(z.string()).describe("この相談に合いそうな考え方のタイトルを、合う順に2つまで。登録済みのものだけ。無ければ空"),
  small_talk: z.boolean().describe("あいさつ・お礼・うれしい報告など、助言がいらず、考え方がなくても返せるメッセージか"),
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

/** 下書きの直し方 */
export type DraftChange = "short" | "soft" | "other";

/** 先生が補助の画面から頼んだこと */
export type HelpAsk = {
  extra: boolean; // 返していない相談が無く、先生から追加で送る1通
  change?: DraftChange;
  current: string; // いまの下書き。change があるときだけ使う
};

export type DraftContext = {
  supporterName: string;
  persona: string; // 分身の人格（persona.ts）。空なら決めていない
  beliefs: BeliefInput[];
  client: { name: string; concern: string; goal: string; caution: string; worsenedBefore: boolean };
  record?: string; // その人のこれまで（clientRecord.ts）。見本や練習では無い
  history: { sender: "相談者" | "先生" | "案内"; body: string; day?: string }[];
  examples: { client: string; original: string; corrected: string }[]; // original は分身の下書き。無ければ空
  message: string; // 今回の相談。追加で送る1通のときは空
  today?: string; // 今回の返事を書く日
  help?: HelpAsk;
  /** 下書きに入れる考え方。"" なら入れずに、話の流れと人格だけで書く。無ければ、AIが登録から選んで元にする */
  add?: string;
};
