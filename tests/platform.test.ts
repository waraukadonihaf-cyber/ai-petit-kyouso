import { describe, expect, it } from "vitest";
import { biggestLift, hintLines, jstDay, matchSalon, parseJstLocal, seatsLeft, workStreak, fmtEventDate } from "@/lib/platform";

describe("最終プラットフォーム（かんたん版）の小さな関数", () => {
  it("日本時間の日付にする（UTCの15時以降は翌日）", () => {
    expect(jstDay(new Date("2026-12-16T14:59:00Z"))).toBe("2026-12-16");
    expect(jstDay(new Date("2026-12-16T15:00:00Z"))).toBe("2026-12-17");
  });

  it("ワークの継続日数を数える", () => {
    expect(workStreak([], "2026-12-16")).toBe(0);
    expect(workStreak(["2026-12-16", "2026-12-15", "2026-12-14"], "2026-12-16")).toBe(3);
    // 今日まだ書いていなくても、昨日まで続いていれば途切れない
    expect(workStreak(["2026-12-15", "2026-12-14"], "2026-12-16")).toBe(2);
    // 一日あくと、そこで止まる
    expect(workStreak(["2026-12-16", "2026-12-14"], "2026-12-16")).toBe(1);
    // 月またぎ
    expect(workStreak(["2026-12-01", "2026-11-30"], "2026-12-01")).toBe(2);
  });

  it("日時入力は日本時間として読む", () => {
    expect(parseJstLocal("2026-12-20T20:00")?.toISOString()).toBe("2026-12-20T11:00:00.000Z");
    expect(parseJstLocal("あした")).toBeNull();
    expect(parseJstLocal("")).toBeNull();
  });

  it("残りの席", () => {
    expect(seatsLeft(0, 5)).toBeNull();
    expect(seatsLeft(1, 0)).toBe(1);
    expect(seatsLeft(3, 5)).toBe(0);
  });

  it("日時の表示", () => {
    expect(fmtEventDate(new Date("2026-12-20T11:00:00Z"))).toBe("12/20（日）20:00");
  });

  it("悩みの言葉で先生を探す", () => {
    const tetsu = { name: "てつパパのサロン", supporterName: "てつパパ", category: "夫婦関係・不倫", catchphrase: "再構築の手順。", intro: "" };
    const mizuki = { name: "みずきの部屋", supporterName: "みずき先生", category: "モラハラ", catchphrase: "抜け出す伴走。", intro: "" };
    expect(matchSalon(tetsu, "夫の不倫")).toBe(true);
    expect(matchSalon(mizuki, "夫の不倫")).toBe(false);
    expect(matchSalon(mizuki, "モラハラ")).toBe(true);
    expect(matchSalon(mizuki, "")).toBe(true);
    expect(matchSalon(tetsu, "再構築")).toBe(true);
  });

  it("この1週間で、いちばん楽になった人を選ぶ", () => {
    expect(biggestLift([])).toBeNull();
    expect(biggestLift([{ name: "B", moods: [3] }, { name: "C", moods: [4, 2] }])).toBeNull();
    expect(biggestLift([{ name: "B", moods: [2, 3] }, { name: "C", moods: [1, 2, 4] }])).toMatchObject({
      name: "C",
      from: "しんどい",
      to: "すこし楽",
    });
  });

  it("下書きを、話すヒントに分ける", () => {
    expect(hintLines("話してくれてありがとう。焦らなくて大丈夫です。\n一緒に考えましょう")).toEqual([
      "話してくれてありがとう。",
      "焦らなくて大丈夫です。",
      "一緒に考えましょう",
    ]);
    expect(hintLines("")).toEqual([]);
    expect(hintLines("一。二。三。四。五。")).toHaveLength(4);
  });
});
