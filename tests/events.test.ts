import { describe, expect, it } from "vitest";
import { eventCalendar, eventRange, movedEvents, placeUrl, splitEvents, untilLabel, type EventWithEntries } from "@/lib/events";

const jst = (s: string) => new Date(`2026-12-${s}:00+09:00`);
const event = (id: string, startsAt: Date, clients: string[] = []): EventWithEntries => ({
  id,
  salonId: "s",
  kind: "ROUNDTABLE",
  title: "座談会",
  startsAt,
  durationMin: 60,
  capacity: 0,
  place: "",
  note: "",
  bring: "",
  memo: "",
  cancelledAt: null,
  createdAt: startsAt,
  entries: clients.map((clientId) => ({ clientId })),
});

describe("相談者の「セッション」", () => {
  it("個別セッションは、本人にだけ出す", () => {
    const list = [{ ...event("one", jst("26T20:00"), ["you"]), kind: "SESSION" }, { ...event("open", jst("26T20:00")), kind: "SESSION" }];
    expect(splitEvents(list, "me", jst("25T12:00"))).toEqual({ mine: [], others: [] });
    expect(splitEvents(list, "you", jst("25T12:00")).mine.map((e) => e.id)).toEqual(["one"]);
  });


  it("自分の予約は終わるまで、ほかの予定は始まるまで出す", () => {
    const list = [event("mine", jst("26T20:00"), ["me"]), event("other", jst("26T20:00"), ["you"])];
    const ids = (at: Date) => {
      const r = splitEvents(list, "me", at);
      return [r.mine.map((e) => e.id), r.others.map((e) => e.id)];
    };
    expect(ids(jst("26T19:59"))).toEqual([["mine"], ["other"]]);
    expect(ids(jst("26T20:30"))).toEqual([["mine"], []]);
    expect(ids(jst("26T21:00"))).toEqual([[], []]);
  });

  it("日時が変わったことは、まだ確かめていない本人にだけ出す", () => {
    const moved = { ...event("a", jst("29T20:00")), entries: [{ clientId: "me", movedFrom: jst("28T20:00") }, { clientId: "you", movedFrom: null }] };
    expect(movedEvents([moved], "me")).toEqual([{ event: moved, from: jst("28T20:00") }]);
    expect(movedEvents([moved], "you")).toEqual([]);
  });

  it("あと何日かは、日本時間の日付で数える", () => {
    const start = jst("26T20:00");
    expect(["24T23:59", "25T00:00", "26T00:10", "26T20:00"].map((t) => untilLabel(start, jst(t)))).toEqual(["あと2日", "明日", "今日", "いま開催中"]);
  });

  it("時間の幅は、日をまたいでも終わりの時刻が出る", () => {
    expect(eventRange(event("a", jst("26T23:30")))).toBe("12/26（土）23:30〜00:30");
  });

  it("参加方法からURLだけを取り出す", () => {
    expect(placeUrl("時間になったら https://zoom.example/j/1?pwd=a を開く")).toBe("https://zoom.example/j/1?pwd=a");
    expect(placeUrl("https://zoom.example/j/1。遅れてもOK")).toBe("https://zoom.example/j/1");
    expect(placeUrl("渋谷のカフェ")).toBeNull();
    expect(placeUrl("javascript:alert(1)")).toBeNull();
  });

  it("カレンダー用のファイル。1行75バイトまでで、改行や記号で壊れない", () => {
    const text = eventCalendar({ ...event("a", jst("26T20:00")), title: "お話会\nEND:VEVENT", place: "渋谷、1,2階; ".repeat(12) }, jst("24T00:00"));
    expect(text).toContain("DTSTART:20261226T110000Z\r\nDTEND:20261226T120000Z\r\n");
    expect(text).toContain("SUMMARY:お話会\\nEND:VEVENT\r\n");
    expect(text.replace(/\r\n /g, "")).toContain("1\\,2階\\;");
    for (const line of text.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });
});
