import { describe, expect, it } from "vitest";
import { byConcern, messageToSupporter, salonStatus, sinceLabel, waitLabel, type SalonSource } from "@/lib/salonStatus";

const now = Date.parse("2026-12-24T09:00:00Z"); // 日本時間 18:00
const HOUR = 60 * 60 * 1000;
const ago = (hours: number) => new Date(now - hours * HOUR);
const client = (id: string, days = 60) => ({ id, name: id, createdAt: ago(days * 24) });
const make = (over: Partial<SalonSource> = {}, wrote: [string, Date][] = []) =>
  salonStatus(
    { id: "s", name: "サロン", supporterName: "はるか先生", phase1HoldAll: true, showAiNote: true, clients: [], pending: [], unreadAlerts: 0, lastReplyAt: null, ...over },
    new Map(wrote),
    now,
  );

describe("サロンの状況", () => {
  it("待ち時間の表し方", () => {
    expect(waitLabel(0)).toBe("1分");
    expect(waitLabel(40 * 60 * 1000)).toBe("40分");
    expect(waitLabel(23.9 * HOUR)).toBe("23時間");
    expect(waitLabel(24 * HOUR)).toBe("1日");
    expect(waitLabel(51 * HOUR)).toBe("2日と3時間");
  });

  it("最後の返事は、日本時間の日付で数える", () => {
    expect(sinceLabel(new Date("2026-12-24T05:10:00Z"), now)).toBe("今日 14:10");
    expect(sinceLabel(new Date("2026-12-23T14:59:00Z"), now)).toBe("昨日");
    expect(sinceLabel(new Date("2026-12-23T15:01:00Z"), now)).toBe("今日 0:01");
    expect(sinceLabel(new Date("2026-12-21T05:00:00Z"), now)).toBe("3日前");
  });

  it("待っている人は1人1行で、長い順。1日以上で気にかける", () => {
    const s = make({
      clients: [client("a"), client("b")],
      pending: [
        { clientId: "a", createdAt: ago(2) },
        { clientId: "b", createdAt: ago(5) },
        { clientId: "b", createdAt: ago(25) },
      ],
    });
    expect(s.waitingCount).toBe(3);
    expect(s.waiting.map((w) => [w.name, w.count, w.label, w.long])).toEqual([
      ["b", 2, "1日と1時間", true],
      ["a", 1, "2時間", false],
    ]);
    expect(s.concern).toBe("wait");
  });

  it("書き込みがない人：10日以上。入ったばかりの人と、返事を待っている人は入れない", () => {
    const s = make(
      { clients: [client("quiet"), client("never"), client("new", 3), client("active"), client("waiting")], pending: [{ clientId: "waiting", createdAt: ago(1) }] },
      [["quiet", ago(11 * 24)], ["active", ago(9 * 24)], ["waiting", ago(20 * 24)]],
    );
    expect(s.quiet).toEqual([
      { name: "never", label: "まだ書き込みなし" },
      { name: "quiet", label: "11日前" },
    ]);
    expect(s.concern).toBeNull(); // 5人中2人なので、まだ気にかけるほどではない
  });

  it("気にかけたい順：急ぎ → 1日以上の待ち → 書き込みがない人が半分以上 → そのほか", () => {
    const urgent = make({ unreadAlerts: 1 });
    const wait = make({ clients: [client("a")], pending: [{ clientId: "a", createdAt: ago(24) }] });
    const quiet = make({ clients: [client("a"), client("b", 1)] });
    const fine = make({ clients: [client("a")] }, [["a", ago(1)]]);
    expect([fine, quiet, wait, urgent].sort(byConcern).map((s) => s.concern)).toEqual(["urgent", "wait", "quiet", null]);
  });

  it("先生に送る文章に、相談者の名前を入れない", () => {
    const s = make({ clients: [client("さくら")], pending: [{ clientId: "さくら", createdAt: ago(51) }] });
    const text = messageToSupporter(s, "https://example.com/s/queue");
    expect(text).toContain("1件");
    expect(text).toContain("2日と3時間");
    expect(text).not.toContain("さくら");
    expect(messageToSupporter(make(), "https://example.com")).toBe("");
  });
});
