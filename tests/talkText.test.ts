import { describe, expect, it } from "vitest";
import { dayLabel, firstWords, groupTalks, pickQuote, readyToSummarize } from "@/lib/talkText";
import { VOICE_ONLY_TEXT } from "@/lib/voice";

const msg = (body: string) => ({ body });
const at = (sender: "CLIENT" | "SUPPORTER" | "SYSTEM", iso: string, body = "") => ({ sender, body, createdAt: new Date(`${iso}:00+09:00`) });

describe("話した日ごとにまとめる", () => {
  it("日本時間で分け、次の日に届いた返事は、もとの話に付ける", () => {
    const talks = groupTalks([
      at("CLIENT", "2026-12-20T21:00", "a"),
      at("SUPPORTER", "2026-12-21T09:00", "b"),
      at("CLIENT", "2026-12-23T00:10", "c"),
      at("CLIENT", "2026-12-23T23:50", "d"),
      at("SUPPORTER", "2026-12-24T00:10", "e"),
    ]);
    expect(talks.map((t) => [t.day, t.messages.map((m) => m.body).join("")])).toEqual([
      ["2026-12-23", "cde"],
      ["2026-12-20", "ab"],
    ]);
  });

  it("まだ話していないうちに届いた言葉は、届いた日ごとに分ける", () => {
    const talks = groupTalks([at("SUPPORTER", "2026-12-20T09:00"), at("SUPPORTER", "2026-12-21T09:00"), at("CLIENT", "2026-12-21T10:00")]);
    expect(talks.map((t) => [t.day, t.messages.length])).toEqual([
      ["2026-12-21", 2],
      ["2026-12-20", 1],
    ]);
  });

  it("要約するのは、返事が届いていて、きょうの話ではないものだけ", () => {
    const asked = at("CLIENT", "2026-12-20T21:00");
    const answered = [asked, at("SUPPORTER", "2026-12-21T09:00")];
    expect(readyToSummarize([asked], "2026-12-25")).toBe(false);
    expect(readyToSummarize(answered, "2026-12-21")).toBe(false);
    expect(readyToSummarize(answered, "2026-12-22")).toBe(true);
    expect(readyToSummarize([asked, at("SYSTEM", "2026-12-20T21:01")], "2026-12-22")).toBe(false);
  });
});

describe("見出しと日付", () => {
  it("要約が無いときは、相談者が書いた最初の一文。あいさつだけの文は飛ばす", () => {
    expect(firstWords([at("SUPPORTER", "2026-12-20T09:00", "おはよう。"), at("CLIENT", "2026-12-20T10:00", "こんばんは。夜に眠れません。つらいです。")])).toBe("夜に眠れません。");
    expect(firstWords([at("CLIENT", "2026-12-20T10:00", "こんばんは。")])).toBe("こんばんは。");
    expect(firstWords([at("CLIENT", "2026-12-20T10:00", "あ".repeat(200))])).toHaveLength(60);
    expect(firstWords([at("SUPPORTER", "2026-12-20T09:00", VOICE_ONLY_TEXT)])).toBe("声のメッセージが届いています。");
  });

  it("先生の一文は、あいさつを避けて、本文からそのまま選ぶ", () => {
    const body = "Aさん、話してくれてありがとう。迷うのは自然なことです。わからないままで大丈夫ですよ。眠れていますか？";
    expect(pickQuote([msg(body)])).toBe("わからないままで大丈夫ですよ。");
    expect(pickQuote([msg("ありがとう。")])).toBe("ありがとう。");
    expect(pickQuote([msg("あ".repeat(200))])).toHaveLength(60);
  });

  it("日付の区切り", () => {
    expect(dayLabel("2026-12-25", "2026-12-25")).toBe("今日");
    expect(dayLabel("2026-12-24", "2026-12-25")).toBe("昨日");
    expect(dayLabel("2026-12-20", "2026-12-25")).toBe("12月20日（日）");
    expect(dayLabel("2026-12-31", "2027-01-05")).toBe("2026年12月31日（木）");
  });
});
