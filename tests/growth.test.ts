import { describe, expect, it } from "vitest";
import { growth, timeParts, type TimedReply } from "@/lib/growth";
import { worthTeaching } from "@/lib/ideaHintData";
import { DEFAULT_KEYWORDS } from "@/lib/safety";

const many = (n: number, choice: TimedReply["choice"], durationSec: number | null): TimedReply[] => Array.from({ length: n }, () => ({ choice, durationSec }));

describe("分身で何人ふえたか", () => {
  it("記録がそろうまでは、くらべず、あと何件かを出す", () => {
    const own = many(3, "OWN", 300);
    expect(growth(3, [...own, ...many(2, "SEND_AS_IS", 100)], own)).toEqual({ people: 3, ownLeft: 2, draftLeft: 3, compare: null });
  });
  it("同じ時間を全部自分で書くのに使ったときの人数を出す", () => {
    const own = many(5, "OWN", 360);
    // 自分で5件＋下書きから15件。下書きは半分の時間なので、12.5件ぶんの時間
    const g = growth(20, [...own, ...many(10, "SEND_AS_IS", 180), ...many(5, "EDIT_SEND", 180)], own);
    expect(g.compare).toEqual({ ownSec: 360, draftSec: 180, alone: 13 });
  });
  it("下書きのほうが遅ければ、ふえたとは言わない", () => {
    const own = many(5, "OWN", 100);
    expect(growth(9, [...own, ...many(5, "EDIT_SEND", 200)], own).compare).toEqual({ ownSec: 100, draftSec: 200, alone: null });
  });
  it("開いたまま離れていた記録・時間のない記録・セッションの誘いは、時間に数えない", () => {
    const own = [...many(5, "OWN", 300), ...many(4, "OWN", 9000), ...many(4, "OWN", null)];
    expect(growth(5, [...many(5, "SEND_AS_IS", 60), ...many(9, "INVITE_SESSION", 5)], own).compare).toMatchObject({ ownSec: 300, draftSec: 60 });
    expect(growth(5, many(5, "SEND_AS_IS", 60), many(9, "OWN", 9000)).ownLeft).toBe(5);
  });
  it("時間の書き方", () => {
    expect([40, 60, 150, 750].map((s) => timeParts(s).join(""))).toEqual(["40秒", "1分", "2.5分", "13分"]);
  });
});

it("考え方を書く題材に、あいさつと危険な相談は出さない", () => {
  const ok = (t: string) => worthTeaching(t, DEFAULT_KEYWORDS);
  for (const t of ["はーい", "はい", "うん", "ありがとうございます！", "了解です", "おはようございます", "こんにちは", "お疲れさまです", "助けてください", "夫に死ねと言われました"]) expect(ok(t), t).toBe(false);
  for (const t of ["帰省", "お金", "はじめての相談", "夫への不満", "ありがとうが言えない", "友だちが助けてくれました"]) expect(ok(t), t).toBe(true);
});
