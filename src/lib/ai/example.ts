import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { SAMPLE_CLIENT, type DraftBase } from "@/lib/draftBase";
import { callName } from "@/lib/replyStyle";
import { DEFAULT_MODEL, systemPrompt } from "./claude";
import { aiEnabled } from "./index";

const ExampleSchema = z.object({
  ask: z.string().describe("相談者から届きそうな、短い相談。60字以内"),
  reply: z.string().describe("その相談への、分身の返信"),
});
export type Example = z.infer<typeof ExampleSchema>;

const MOCK_ASK: Record<string, string> = {
  夫婦: "夫に合わせたあと、いつも悲しくなります。",
  "家族・義実家": "義実家へ行くのが、いまからゆううつです。",
  仕事: "仕事で失敗して、自信がなくなりました。",
  自分の気持ち: "自分のことが、好きになれません。",
};

/** この考え方を使うと、どう返すかの例。実際の相談は使わない。AIが使えないときは仮の文、断られたときは null */
export async function makeExample(base: DraftBase, title: string, before = ""): Promise<Example | null> {
  const belief = base.beliefs.find((b) => b.title === title);
  if (!belief) return null;
  if (!aiEnabled()) {
    return {
      ask: MOCK_ASK[belief.category] ?? "最近、気持ちが落ち着きません。",
      reply: `${callName(base.howToCall, SAMPLE_CLIENT.name)}、話してくれてありがとう。「${belief.title}」という考え方で、一緒に見てみませんか。${belief.summary}`,
    };
  }
  const response = await new Anthropic().beta.messages.parse({
    model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    max_tokens: 16000,
    system: systemPrompt({ ...base, client: SAMPLE_CLIENT, history: [], examples: [], message: "" }),
    messages: [
      {
        role: "user",
        content: `先生が確かめるための、見本を1つ作ります。実際の相談ではありません。
考え方「${belief.title}」を使って返すのが自然な、短い相談を1つ考え、その相談への返信を書いてください。
相談者の名前は「${SAMPLE_CLIENT.name}」。危険・医療・法律にかかわる相談は選ばないでください。${before ? `\n次の相談とは、ちがう場面にしてください：${before}` : ""}`,
      },
    ],
    output_config: { format: zodOutputFormat(ExampleSchema) },
  });
  if (response.stop_reason === "refusal") return null;
  if (!response.parsed_output) throw new Error("AIの出力を読み取れませんでした");
  return response.parsed_output;
}
