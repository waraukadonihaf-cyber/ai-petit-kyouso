import { describe, expect, it } from "vitest";
import type { AdminPerson } from "@/lib/adminPeople";
import { lastUsedLabel, selectPeople, type PeopleFilter } from "@/lib/peopleSort";
import { dayLabel, daysSince } from "@/lib/time";

const p = (id: string, createdAt: number, lastUsedAt: number | null, more: Partial<AdminPerson> = {}): AdminPerson => ({
  id, name: id, role: "CLIENT", salonId: "s1", salonName: "まこと相談室", loginId: id, registered: true, state: "ok",
  createdAt, createdLabel: "", lastUsedAt, lastUsedDays: null, ...more,
});
const people = [
  p("a", 1, 50),
  p("b", 4, null, { state: "none", registered: false, loginId: null }),
  p("c", 3, 10, { salonId: "s2", salonName: "ことばの庭" }),
  p("d", 2, 90, { role: "OPS", salonId: "", salonName: "" }),
];
const all: PeopleFilter = { role: "ALL", salonId: "", state: "ALL", query: "", sort: "new" };
const ids = (f: Partial<PeopleFilter>, keep = "") => selectPeople(people, { ...all, ...f }, keep).map((x) => x.id).join("");

describe("ログイン管理の並べ替えとしぼりこみ", () => {
  it("追加した日で並べ替える", () => {
    expect(ids({})).toBe("bcda");
    expect(ids({ sort: "old" })).toBe("adcb");
  });
  it("使った日で並べ替え、記録がない人はいつも最後", () => {
    expect(ids({ sort: "idle" })).toBe("cadb");
    expect(ids({ sort: "recent" })).toBe("dacb");
  });
  it("サロンごとに並べ、サロンのない運営は最後", () => {
    expect(ids({ sort: "salon" })).toBe("cbad");
  });
  it("しぼりこみを重ねられる", () => {
    expect(ids({ salonId: "s1" })).toBe("ba");
    expect(ids({ salonId: "s1", state: "ok" })).toBe("a");
    expect(ids({ role: "OPS" })).toBe("d");
    expect(ids({ query: " ことば " })).toBe("c");
  });
  it("リンクを出した人は、状態が変わっても残す", () => {
    expect(ids({ state: "none" }, "a")).toBe("ba");
  });
});

describe("日付の出し方", () => {
  const at = Date.parse("2026-12-24T01:00:00+09:00");
  it("日本時間の日付で数える", () => {
    expect(daysSince(new Date("2026-12-23T23:00:00+09:00"), at)).toBe(1);
    expect(daysSince(new Date("2026-12-24T00:30:00+09:00"), at)).toBe(0);
    expect([null, 0, 1, 45].map(lastUsedLabel)).toEqual(["ー", "今日", "昨日", "45日前"]);
  });
  it("今年でなければ年も出す", () => {
    expect(dayLabel(new Date("2026-12-01T00:30:00+09:00"), at)).toBe("12/1");
    expect(dayLabel(new Date("2025-12-31T12:00:00+09:00"), at)).toBe("2025/12/31");
  });
});
