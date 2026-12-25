import { describe, expect, it } from "vitest";
import { systemPrompt } from "@/lib/ai/claude";
import { asIsRate, draftScore } from "@/lib/draftScore";
import { TYPES, callName, fromOldStyle, personaOf, typeOf, typeReply, typeText } from "@/lib/persona";

const old = { howToCall: "〇〇さん", tone: "", replyLength: "", emoji: "", wordsUse: "", wordsAvoid: "" };

describe("分身の人格", () => {
  it("呼び方の行を読む。無ければ名前＋さん", () => {
    expect(callName("", "さくら")).toBe("さくらさん");
    expect(callName("口調：短く\n呼び方：〇〇ちゃん", "さくら")).toBe("さくらちゃん");
    expect(callName("呼び方: 「○○」。", "さくら")).toBe("さくら");
    expect(callName("呼び方：呼び捨てにしない", "さくら")).toBe("さくらさん");
  });
  it("タイプを選ぶと文が入り、書いてある呼び方は残る", () => {
    const text = typeText(TYPES[1], "呼び方：〇〇ちゃん");
    expect(text).toMatch(/^どんな人：.*\n口調：.*\n返し方：.*\nしないこと：.*\n呼び方：〇〇ちゃん$/);
    expect(typeReply(text)).toMatch(/^さくらちゃん、/);
    expect(typeOf(`${text}\n長さ：短め`)).toBe(TYPES[1]);
    expect(typeReply(`${text}\n長さ：短め`)).toBeNull();
    expect(typeOf("")).toBeUndefined();
  });
  it("前に決めた設定は、文に変えて残す。保存したら、空でもそちらを使う", () => {
    expect(fromOldStyle(old, [])).toBe("");
    const set = { ...old, howToCall: "〇〇ちゃん", tone: "soft", replyLength: "short", emoji: "none", wordsUse: "「話してくれてありがとう」", wordsAvoid: "「我慢しましょう」「頑張って」" };
    const scenes = [
      { key: "thanks", title: "", choice: "joy", note: "名前を呼ぶ" },
      { key: "own-1", title: "ひさしぶりのとき", choice: "", note: "理由は\n聞かない" },
    ];
    expect(fromOldStyle(set, scenes).split("\n")).toEqual([
      "口調：「です・ます」で、やわらかく",
      "長さ：3〜4文",
      "絵文字：使わない",
      "よく使う言葉：「話してくれてありがとう」",
      "しないこと：「我慢しましょう」「頑張って」と言う",
      "お礼や、うれしい報告：一緒によろこぶ。名前を呼ぶ",
      "ひさしぶりのとき：理由は 聞かない",
      "呼び方：〇〇ちゃん",
    ]);
    expect(personaOf({ ...set, persona: null }, scenes)).toContain("呼び方：〇〇ちゃん");
    expect(personaOf({ ...set, persona: "" }, scenes)).toBe("");
  });
  it("AIへの決まりに、人格が入る", () => {
    const ctx = { supporterName: "先生", beliefs: [], client: { name: "さくら", concern: "", goal: "", caution: "", worsenedBefore: false }, history: [], examples: [], message: "" };
    expect(systemPrompt({ ...ctx, persona: "口調：短く言い切る" })).toContain("<人格>\n口調：短く言い切る\n</人格>");
    expect(systemPrompt({ ...ctx, persona: "" })).toContain("（決めていません）");
  });

  it("考え方を足さない下書きでは、中身を渡さず、候補の名前だけを渡す", () => {
    const ctx = { supporterName: "先生", beliefs: [], client: { name: "さくら", concern: "", goal: "", caution: "", worsenedBefore: false }, history: [], examples: [], message: "" };
    const belief = { title: "土台", summary: "一言", body: "詳しい中身", autonomy: 2, category: "", model: null };
    const plain = systemPrompt({ ...ctx, persona: "", beliefs: [belief], add: "" });
    expect(plain).toContain("先生の考え方は、入れない");
    expect(plain).toContain("- 土台：一言");
    expect(plain).not.toContain("詳しい中身");
    expect(systemPrompt({ ...ctx, persona: "", beliefs: [belief], add: "土台" })).toContain("# 入れる考え方\n1. 土台");
  });
});

it("下書きの成績を数える。L4は重さごとの表に入れない", () => {
  expect([asIsRate({ total: 9, asIs: 9 }), asIsRate({ total: 100, asIs: 72 })]).toEqual([null, 72]);
  const s = draftScore([
    { choice: "SEND_AS_IS", level: 0 },
    { choice: "EDIT_SEND", level: 0 },
    { choice: "INVITE_SESSION", level: 4 },
  ]);
  expect(s).toMatchObject({ total: 3, asIs: 1, edited: 1, own: 1 });
  expect(s.levels.map((l) => [l.total, l.asIs])).toEqual([[2, 1], [0, 0], [0, 0], [0, 0]]);
});
