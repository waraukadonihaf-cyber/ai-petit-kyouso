import { claudeDraft } from "./claude";
import { mockDraft } from "./mock";
import type { DraftContext, DraftResult } from "./types";

export function aiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** APIキーがあれば本物のAI、無ければ仮のAI。本物が失敗したら仮のAIで下書きだけ作る */
export async function generateDraft(ctx: DraftContext): Promise<{ result: DraftResult; mode: "claude" | "mock" | "error" }> {
  if (!aiEnabled()) return { result: mockDraft(ctx), mode: "mock" };
  try {
    return { result: await claudeDraft(ctx), mode: "claude" };
  } catch (err) {
    console.error("[ai] 下書きの作成に失敗しました", err);
    const fallback = mockDraft(ctx);
    return {
      result: { ...fallback, rationale: "AIの呼び出しに失敗したため、仮のAIで下書きを作りました。内容をよく確認してください。" },
      mode: "error",
    };
  }
}
