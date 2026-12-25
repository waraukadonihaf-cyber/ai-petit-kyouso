import { describe, expect, it } from "vitest";
import { asIsRate, draftScore } from "@/lib/draftScore";
import { SCENES, TONES, callName, chatSample, known, sceneRules, sceneSummary, styleRules, styleSample } from "@/lib/replyStyle";

const none = { tone: "", replyLength: "", emoji: "", howToCall: "" };

describe("話し方", () => {
  it("指定しないときも、呼び方は名前＋さん", () => {
    expect(callName("", "さくら")).toBe("さくらさん");
    expect(callName("〇〇ちゃん", "さくら")).toBe("さくらちゃん");
    expect(known(TONES, "soft")).toBe("soft");
    expect(known(TONES, "変な値")).toBe("");
  });
  it("えらんだものがAIへの決まりに入る", () => {
    expect(styleRules(none).filter((r) => r.includes("指定なし"))).toHaveLength(3);
    const rules = styleRules({ tone: "casual", replyLength: "short", emoji: "none", howToCall: "" }).join("\n");
    expect(rules).toContain("くだけて");
    expect(rules).toContain("3〜4文");
    expect(rules).toContain("絵文字：使わない");
  });
  it("見本は、えらぶたびに変わる", () => {
    const short = styleSample({ ...none, replyLength: "short" });
    expect(short.length).toBeLessThan(styleSample(none).length);
    expect(styleSample({ ...none, tone: "casual" })).not.toBe(styleSample(none));
    expect(chatSample({ ...none, emoji: "some" })).not.toBe(chatSample(none));
    expect(styleSample(none, ["一緒にやってみよう"])).toMatch(/一緒にやってみよう。$/);
  });
  it("決めた場面だけをAIに渡す", () => {
    const rows = [
      { key: "hard", title: "", choice: "receive", note: "「がんばって」とは言わない" },
      { key: "chat", title: "", choice: "", note: "" },
      { key: "own-1", title: "ひさしぶりのとき", choice: "", note: "間があいた理由は聞かない" },
    ];
    const rules = sceneRules(rows);
    expect(rules.map((r) => r.title)).toEqual([SCENES[0].title, "ひさしぶりのとき"]);
    expect(rules[0].rule).toContain("助言や提案はしない。先生の言葉：「がんばって」とは言わない");
    expect(sceneSummary(rows[0])).toBe("受け止めるだけ");
    expect(sceneSummary(rows[1])).toBe("");
    expect(sceneSummary(rows[2])).toBe("間があいた理由は聞かない");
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
