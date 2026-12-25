import { describe, expect, it } from "vitest";
import { byPerson, lookOf, replyOrder, rowWords, sortBoard, statusWords, waitShort, waitWords, type BoardPerson } from "@/lib/clientBoard";

const at = Date.parse("2026-12-24T09:00:00Z"); // 日本時間 18:00
const HOUR = 60 * 60 * 1000;
const ago = (h: number) => new Date(at - h * HOUR);
const person = (over: Partial<BoardPerson>): BoardPerson => ({ status: "いつも通り", waitingSince: null, lastWroteAt: null, lastTalkAt: null, createdAt: ago(900), ...over });

describe("相談者の状態の見せ方", () => {
  it("待っている時間は短く言う", () => {
    expect([0.5, 8, 26, 51].map((h) => waitShort(h * HOUR))).toEqual(["30分", "8時間", "1日", "2日"]);
    expect(waitWords("CAUTION", ago(2), at)).toBe("要注意・2時間待ち");
    expect(waitWords("NEW_BELIEF", ago(26), at)).toBe("1日待ち");
  });

  it("状態のひとこと", () => {
    expect(statusWords(person({ status: "離れそう", lastWroteAt: ago(20 * 24), lastTalkAt: ago(12 * 24) }), at)).toBe("12日やりとりなし");
    expect(statusWords(person({ lastWroteAt: ago(24) }), at)).toBe("きのう話しました");
    expect(statusWords(person({ lastWroteAt: ago(3) }), at)).toBe("3時間前に話しました");
    expect(statusWords(person({ status: "新しく入った" }), at)).toBe("まだ相談はありません");
  });

  it("分け方", () => {
    expect((["要注意", "直接話したい", "返信待ち", "離れそう", "新しく入った", "いつも通り"] as const).map((s) => lookOf(s).group)).toEqual(["wait", "wait", "wait", "away", "ok", "ok"]);
  });

  it("一覧は、急ぎが先で、同じ状態なら長く待っている順", () => {
    const list = [
      { id: "普通", ...person({ lastWroteAt: ago(20) }) },
      { id: "8時間", ...person({ status: "返信待ち", waitingSince: ago(8) }) },
      { id: "26時間", ...person({ status: "返信待ち", waitingSince: ago(26) }) },
      { id: "離れ", ...person({ status: "離れそう" }) },
      { id: "要注意", ...person({ status: "要注意", waitingSince: ago(1) }) },
    ];
    expect(sortBoard(list).map((p) => p.id)).toEqual(["要注意", "26時間", "8時間", "離れ", "普通"]);
  });

  it("返す順は、要注意、直接話したい、あとは理由によらず長く待っている順", () => {
    const h = (id: string, reason: "CAUTION" | "DIRECT" | "NEW_BELIEF" | "REVIEW" | "NONE", hours: number) => ({ id, reason, createdAt: ago(hours) });
    const { urgent, rest } = replyOrder([h("a", "NEW_BELIEF", 3), h("b", "NONE", 30), h("c", "DIRECT", 40), h("d", "CAUTION", 1), h("e", "REVIEW", 10)]);
    expect([urgent.map((x) => x.id), rest.map((x) => x.id)]).toEqual([["d", "c"], ["b", "e", "a"]]);
  });

  it("一覧には、待っている時間か、最後にやりとりした日を出す", () => {
    expect(rowWords(person({ status: "要注意", waitingSince: ago(2) }), at)).toBe("要注意・2時間待ち");
    expect(rowWords(person({ status: "返信待ち", waitingSince: ago(8) }), at)).toBe("8時間待ち");
    expect(rowWords(person({ status: "離れそう", lastTalkAt: ago(12 * 24) }), at)).toBe("12日やりとりなし");
    expect(rowWords(person({ lastTalkAt: ago(24) }), at)).toBe("きのう");
    expect(rowWords(person({ status: "新しく入った" }), at)).toBe("新しく入った");
  });

  it("同じ人から続けて届いた相談は、急ぎの理由と、いちばん長い待ち時間でまとめる", () => {
    const h = (id: string, clientId: string, reason: "CAUTION" | "REVIEW", hours: number) => ({ id, clientId, reason, createdAt: ago(hours) });
    const [a, b] = byPerson([h("新", "ゆみ", "REVIEW", 1), h("危", "ゆみ", "CAUTION", 2), h("古", "ゆみ", "REVIEW", 3), h("他", "さとみ", "REVIEW", 5)]);
    expect(a).toMatchObject({ reason: "CAUTION", createdAt: ago(3), count: 3, latest: { id: "新" } });
    expect(b).toMatchObject({ clientId: "さとみ", count: 1 });
  });
});
