import { describe, expect, it } from "vitest";
import { beliefFull, joinWords, roughBelief, splitBelief, splitWords } from "@/lib/beliefText";

describe("分身に教える", () => {
  it("AIがなくても、先生の言葉だけで仮の形にする", () => {
    const said = "行く前に、帰る時間を決めて。\n2時間いたら十分ですよ。";
    expect(roughBelief(said, "帰省")).toEqual({ title: "行く前に、帰る時間を決めて", summary: "行く前に、帰る時間を決めて。", body: said });
    expect(roughBelief("あ".repeat(80), "帰省")).toMatchObject({ title: "帰省", summary: "" });
    expect(roughBelief("  ")).toEqual({ title: "", summary: "", body: "" });
  });

  it("よく使う言葉を1つずつに分けて、同じ形にもどす", () => {
    expect(splitWords("「大丈夫、大丈夫」「一緒に」")).toEqual(["大丈夫、大丈夫", "一緒に"]);
    expect(splitWords("ありがとう、大丈夫\n大丈夫")).toEqual(["ありがとう", "大丈夫"]);
    expect(splitWords("")).toEqual([]);
    expect(joinWords(["大丈夫、大丈夫", "「一緒に」", " "])).toBe("「大丈夫、大丈夫」「一緒に」");
    expect(splitWords(joinWords(["大丈夫、大丈夫"]))).toEqual(["大丈夫、大丈夫"]);
  });

  it("一言と詳しい説明を1つの文章にして、またもとに分けられる", () => {
    const b = { summary: "2時間いたら十分。", body: "先に伝えておく。\n迷ったら帰る。" };
    expect(beliefFull(b)).toBe("2時間いたら十分。\n先に伝えておく。\n迷ったら帰る。");
    expect(splitBelief(beliefFull(b))).toEqual(b);
    expect(beliefFull({ summary: "十分。", body: "十分。先に伝える。" })).toBe("十分。先に伝える。");
    expect(splitBelief("あ".repeat(301))).toEqual({ summary: "", body: "あ".repeat(301) });
    expect(splitBelief(" ")).toEqual({ summary: "", body: "" });
  });
});
