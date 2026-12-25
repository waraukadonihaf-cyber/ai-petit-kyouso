import { describe, expect, it } from "vitest";
import { noteIdea } from "@/lib/opsNoteText";
import { usualSpeed, withinDayRate } from "@/lib/replySpeed";

const AT = Date.UTC(2026, 11, 25);
const HOUR = 3600_000;
/** ago 時間前に届き、took 時間で返した相談。took が null なら、まだ返していない */
const ask = (ago: number, took: number | null) => ({ createdAt: new Date(AT - ago * HOUR), resolvedAt: took === null ? null : new Date(AT - (ago - took) * HOUR) });

describe("いつもの返事の早さ", () => {
  it("返した相談が5件たまるまで出さない", () => {
    expect(usualSpeed([1, 1, 1, 1].map((t) => ask(100, t)), AT)).toBeNull();
    expect(usualSpeed([...[1, 1, 1, 1].map((t) => ask(100, t)), ask(1, null)], AT)).toBeNull();
  });
  it("5件のうち4件が返っている時間を出す", () => {
    expect(usualSpeed([1, 2, 2, 11, 60].map((t) => ask(100, t)), AT)?.label).toBe("半日");
  });
  it("返していない相談も、待った時間で数える", () => {
    const quick = [1, 1, 1, 1, 1].map((t) => ask(100, t));
    expect(usualSpeed(quick, AT)?.label).toBe("1時間");
    expect(usualSpeed([...quick, ask(40, null), ask(40, null)], AT)?.label).toBe("2日");
  });
  it("3日より長いときは出さない", () => {
    expect(usualSpeed([90, 90, 90, 90, 90].map((t) => ask(100, t)), AT)).toBeNull();
  });
});

describe("24時間以内に返せた割合", () => {
  it("届いたばかりでまだ返していない相談は数えず、1日を過ぎたものは返せなかったと数える", () => {
    const list = [ask(50, 1), ask(50, 2), ask(50, 3), ask(50, 30)];
    expect(withinDayRate([...list, ask(2, null)], AT)).toBeNull();
    expect(withinDayRate([...list, ask(30, null)], AT)).toBe(60);
  });
});

it("用意した文は、減ったことには触れない", () => {
  expect(noteIdea({ people: 0, before: 3 })).not.toMatch(/0人|前の7日/);
  expect(noteIdea({ people: 5, before: 3 })).toContain("2人多い");
  expect(noteIdea({ people: 3, before: 5 })).not.toMatch(/前の7日/);
});
