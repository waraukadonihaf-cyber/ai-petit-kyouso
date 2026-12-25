import { describe, expect, it } from "vitest";
import { recordText, type RecordSource } from "@/lib/clientRecord";
import { systemPrompt, userPrompt } from "@/lib/ai/claude";
import { clientStatus } from "@/lib/clientStatus";
import type { User } from "@prisma/client";

const day = (d: string) => new Date(`2026-12-${d}T12:00:00+09:00`);
const base: RecordSource = { at: day("25"), diagnosis: null, messages: [], summaries: [], historyFrom: null, meetings: [], dangerAt: [], notes: [] };
const messages: RecordSource["messages"] = [
  { id: "1", sender: "CLIENT", body: "義母のことで悩んでいます。", createdAt: day("01") },
  { id: "2", sender: "SUPPORTER", body: "話してくれてありがとう。", createdAt: day("02") },
  { id: "3", sender: "CLIENT", body: "少し眠れました。", createdAt: day("20") },
];

describe("その人のこれまで", () => {
  it("はじめての相談なら、そう書く。書くことがない項目は出さない", () => {
    expect(recordText(base)).toBe("## 話した日\n- 今回がはじめての相談");
  });

  it("全文を渡していない、前の話だけを見出しで出す", () => {
    const text = recordText({ ...base, messages, historyFrom: day("20") });
    expect(text).toContain("今回の前に話したのは：2026年12月20日（日）（5日前）");
    expect(text).toContain("2026年12月1日（火）：義母のことで悩んでいます。");
    expect(text).not.toContain("少し眠れました");
  });

  it("要約があれば使い、古い要約は使わない", () => {
    const saved = { day: "2026-12-01", title: "義母との距離", summary: "まず休むことにした。", sourceKey: "2:2" };
    expect(recordText({ ...base, messages, historyFrom: day("20"), summaries: [saved] })).toContain("：義母との距離。まず休むことにした。");
    expect(recordText({ ...base, messages, historyFrom: day("20"), summaries: [{ ...saved, sourceKey: "1:1" }] })).not.toContain("義母との距離");
  });

  it("診断の答え・予定・危険な相談の日・メモを分けて出す", () => {
    const text = recordText({
      ...base,
      diagnosis: { いつごろから: "1年以上", 空: "" },
      meetings: [{ title: "お茶会", startsAt: day("10") }, { title: "個別", startsAt: day("28") }],
      dangerAt: [day("05"), day("05")],
      notes: [{ body: "声が小さめ", createdAt: day("11") }],
    });
    expect(text).toContain("- いつごろから：1年以上");
    expect(text).not.toContain("空：");
    expect(text).toMatch(/もう終わった予定[^#]*お茶会[^#]*## これから会う予定[^#]*個別/);
    expect(text.match(/12月5日/g)).toHaveLength(1);
    expect(text).toMatch(/先生のメモ（相談者には見せていない）\n- .*声が小さめ/);
  });

  it("AIへの頼みに、記録・日付・メモの決まりが入る", () => {
    const ctx = { supporterName: "先生", persona: "", beliefs: [], client: { name: "さくら", concern: "", goal: "", caution: "", worsenedBefore: false }, record: "## 話した日", history: [{ sender: "相談者" as const, body: "こんにちは", day: "12月1日" }], examples: [{ client: "a", original: "", corrected: "b" }], message: "今日の話", today: "12月25日" };
    expect(userPrompt(ctx)).toContain("# これまでの記録\n## 話した日");
    expect(userPrompt(ctx)).toContain("［12月1日］相談者：こんにちは");
    expect(userPrompt(ctx)).toContain("# 今回の相談（12月25日）\n今日の話");
    expect(userPrompt(ctx)).toContain("分身の下書き：（なし）\n先生が送った返信：b");
    expect(systemPrompt(ctx)).toContain("メモがあることを、返信に書かない");
  });
});

describe("離れそう", () => {
  const client = { createdAt: new Date("2026-11-01") } as User;
  it("先生が声をかけたばかりなら外れ、10日たっても続きがなければ、また出る", () => {
    expect(clientStatus(client, [], { createdAt: day("24") }, day("25").getTime())).toBe("いつも通り");
    expect(clientStatus(client, [], { createdAt: day("10") }, day("25").getTime())).toBe("離れそう");
  });
});
