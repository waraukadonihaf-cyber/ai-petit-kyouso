import { prisma } from "./db";

/** 補助の画面に出す、分身の下書き */
export type HelperDraft = {
  id: string; // ReplyDraft の id。届いたときに作った下書きなら空
  text: string;
  added: string[]; // この下書きに入れた考え方の名前
  fit: string[]; // 合いそうな考え方の名前。まだ入れていない
  level: number;
  rationale: string;
  heavy: boolean; // 送る前に、とくによく確かめてほしい
  mode: string; // "claude" 以外は、仮のAIが書いた
};

export type BeliefChoice = { title: string; summary: string };

/** 下書きに足せる考え方の一覧 */
export function beliefChoices(salonId: string): Promise<BeliefChoice[]> {
  return prisma.belief.findMany({ where: { salonId, active: true }, orderBy: { createdAt: "asc" }, select: { title: true, summary: true } });
}
