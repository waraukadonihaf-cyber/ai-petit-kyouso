import { describe, expect, it } from "vitest";
import { countLabel, dayParts, dayRange, groupByDay, needsSummary, pickQuote, verbatim } from "@/lib/dailyWords";
import { VOICE_ONLY_TEXT } from "@/lib/voice";

const msg = (body: string) => ({ body });

describe("先生の言葉を日ごとにまとめる", () => {
  it("日本時間の日ごとに分け、新しい日を先に、日の中は古い順にする", () => {
    const at = (id: string, iso: string) => ({ id, createdAt: new Date(iso) });
    const days = groupByDay([at("c", "2026-12-22T15:00:00Z"), at("b", "2026-12-22T14:59:00Z"), at("a", "2026-12-22T01:00:00Z")]);
    expect(days.map((d) => [d.day, d.messages.map((m) => m.id)])).toEqual([
      ["2026-12-23", ["c"]],
      ["2026-12-22", ["a", "b"]],
    ]);
  });

  it("一文は、あいさつを避けて、本文からそのまま選ぶ", () => {
    const body = "Aさん、話してくれてありがとう。迷うのは自然なことです。わからないままで大丈夫ですよ。眠れていますか？";
    expect(pickQuote([msg(body)])).toBe("わからないままで大丈夫ですよ。");
    expect(pickQuote([msg("ありがとう。")])).toBe("ありがとう。");
    expect(pickQuote([msg("あ".repeat(200))])).toHaveLength(60);
    expect(pickQuote([msg(VOICE_ONLY_TEXT)])).toBe("声のメッセージが届いています。");
  });

  it("AIが言いかえた一文は使わない", () => {
    const list = [msg("わからないままで大丈夫ですよ。")];
    expect(verbatim("「わからないままで大丈夫ですよ。」", list)).toBe("わからないままで大丈夫ですよ。");
    expect(verbatim("わからなくても大丈夫です。", list)).toBeNull();
    expect(verbatim("", list)).toBeNull();
  });

  it("短い日と、文字起こしのない声だけの日は要約しない", () => {
    expect(needsSummary([msg("大丈夫ですよ。")])).toBe(false);
    expect(needsSummary([msg(VOICE_ONLY_TEXT)])).toBe(false);
    expect(needsSummary([msg("あ".repeat(50)), msg("い".repeat(50))])).toBe(true);
  });

  it("日付と通数の表示", () => {
    expect(dayParts("2026-12-23")).toEqual({ month: 12, date: 23, weekday: "水曜日" });
    expect(dayRange("2026-12-23")?.gte.toISOString()).toBe("2026-12-22T15:00:00.000Z");
    expect(dayRange("2026-02-30")).toBeNull();
    expect(dayRange("all")).toBeNull();
    expect(countLabel([{ voice: null }, { voice: {} }])).toBe("メッセージ1通、声1通");
  });
});
