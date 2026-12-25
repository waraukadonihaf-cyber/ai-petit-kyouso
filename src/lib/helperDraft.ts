import { prisma } from "./db";

/** 補助の画面に出す、分身の下書き */
export type HelperDraft = {
  id: string; // ReplyDraft の id。届いたときに作った下書きなら空
  text: string;
  beliefs: { id: string; title: string }[]; // この下書きに使った考え方
  level: number;
  rationale: string;
  heavy: boolean; // 送る前に、とくによく確かめてほしい
  mode: string; // "claude" 以外は、仮のAIが書いた
};

/** 使った考え方の名前から、分身のページへのリンクに要るものを引く。消した考え方は出さない */
export function beliefLinks(salonId: string, titles: string[]) {
  return titles.length ? prisma.belief.findMany({ where: { salonId, title: { in: titles } }, select: { id: true, title: true } }) : Promise.resolve([]);
}
