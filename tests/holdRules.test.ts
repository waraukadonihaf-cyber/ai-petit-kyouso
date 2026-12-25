import { describe, expect, it } from "vitest";
import { decideHold, type HoldInput } from "@/lib/holdRules";
import type { DraftResult } from "@/lib/ai/types";

const ai = (o: Partial<DraftResult> = {}): DraftResult => ({
  draft: "下書き",
  level: 0,
  beliefs_used: ["まず自分の土台を整える"],
  scene: "",
  topic: "話題",
  danger: false,
  medical_or_legal: false,
  wants_direct: false,
  beliefs_conflict: false,
  rationale: "",
  ...o,
});

const base = (o: Partial<HoldInput> = {}): HoldInput => ({
  ai: ai(),
  keywordHit: false,
  knownBeliefs: [{ title: "まず自分の土台を整える", autonomy: 3 }],
  worsenedBefore: false,
  phase1HoldAll: false,
  ...o,
});

describe("decideHold（判断軸）", () => {
  it("当てはまる考え方があり軽い返信なら保留理由なし", () => {
    expect(decideHold(base()).reason).toBe("NONE");
  });
  it("キーワード・AIの危険フラグ・医療法律・L4は要注意", () => {
    expect(decideHold(base({ keywordHit: true })).reason).toBe("CAUTION");
    expect(decideHold(base({ ai: ai({ danger: true }) })).reason).toBe("CAUTION");
    expect(decideHold(base({ ai: ai({ medical_or_legal: true }) })).reason).toBe("CAUTION");
    expect(decideHold(base({ ai: ai({ level: 4 }) })).reason).toBe("CAUTION");
  });
  it("要注意は直接話したいより優先", () => {
    expect(decideHold(base({ keywordHit: true, ai: ai({ wants_direct: true }) })).reason).toBe("CAUTION");
  });
  it("直接話したいは考え方の追加より優先", () => {
    expect(decideHold(base({ ai: ai({ wants_direct: true, beliefs_used: [] }) })).reason).toBe("DIRECT");
  });
  it("未登録の考え方しか使っていなければ考え方の追加", () => {
    const d = decideHold(base({ ai: ai({ beliefs_used: ["AIが作った考え方"] }) }));
    expect(d.reason).toBe("NEW_BELIEF");
    expect(d.beliefsUsed).toEqual([]);
  });
  it("返し方を決めた場面の軽い返信は、考え方がなくても足りないとしない。自動では送らない", () => {
    const thanks = { beliefs_used: [], scene: "お礼や、うれしい報告" };
    const knownScenes = ["お礼や、うれしい報告"];
    expect(decideHold(base({ knownScenes, ai: ai(thanks) }))).toMatchObject({ reason: "REVIEW", autoSend: false });
    expect(decideHold(base({ knownScenes, ai: ai({ ...thanks, level: 1 }) })).reason).toBe("NEW_BELIEF");
    expect(decideHold(base({ ai: ai(thanks) })).reason).toBe("NEW_BELIEF");
    expect(decideHold(base({ knownScenes, keywordHit: true, ai: ai(thanks) })).reason).toBe("CAUTION");
  });
  it("L3・考え方の衝突・悪化した過去は返信の確認", () => {
    expect(decideHold(base({ ai: ai({ level: 3 }) })).reason).toBe("REVIEW");
    expect(decideHold(base({ ai: ai({ beliefs_conflict: true }) })).reason).toBe("REVIEW");
    expect(decideHold(base({ worsenedBefore: true, ai: ai({ level: 2 }) })).reason).toBe("REVIEW");
    expect(decideHold(base({ worsenedBefore: true, ai: ai({ level: 1 }) })).reason).toBe("NONE");
  });
  it("自動送信は全件確認オフ・保留理由なし・考え方がすべて自律レベル3のときだけ", () => {
    expect(decideHold(base()).autoSend).toBe(true);
    expect(decideHold(base({ phase1HoldAll: true })).autoSend).toBe(false);
    expect(decideHold(base({ knownBeliefs: [{ title: "まず自分の土台を整える", autonomy: 2 }] })).autoSend).toBe(false);
    expect(decideHold(base({ ai: ai({ level: 3 }) })).autoSend).toBe(false);
  });
  it("要注意は危険フラグを立てる（医療・法律だけなら立てない）", () => {
    expect(decideHold(base({ keywordHit: true })).danger).toBe(true);
    expect(decideHold(base({ ai: ai({ medical_or_legal: true }) })).danger).toBe(false);
  });
});
