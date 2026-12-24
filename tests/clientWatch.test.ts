import { describe, expect, it } from "vitest";
import { clientWatch, messageAboutClient, selectClients, type ClientFilter, type ClientSource } from "@/lib/clientWatch";

const now = Date.parse("2026-12-24T09:00:00Z"); // 日本時間 18:00
const ago = (hours: number) => new Date(now - hours * 60 * 60 * 1000);
const DAY = 24;
const hold = (id: string, hours: number, more: Partial<ClientSource["holds"][number]> = {}) => ({ id, danger: false, pending: true, createdAt: ago(hours), resolvedAt: null, ...more });
const make = (id: string, over: Partial<ClientSource> = {}) =>
  clientWatch(
    { id, name: id, createdAt: ago(60 * DAY), lastUsedAt: ago(1), salonId: "s1", salonName: "まこと相談室", supporterName: "まこと先生", holds: [], lastWroteAt: null, ...over },
    now,
  );

describe("相談者ひとりずつの様子", () => {
  it("先生が返事をするまでは危険、返事をしたら対応ずみ", () => {
    const open = make("a", { holds: [hold("h1", 0.7, { danger: true }), hold("h2", 0.5)] });
    expect(open.concerns).toEqual(["danger"]);
    expect(open.dangers[0].handled).toBeNull();
    expect(open.handledDay).toBeNull();

    const done = make("a", { holds: [hold("h1", 72, { danger: true, pending: false, resolvedAt: ago(71) })] });
    expect(done.concerns).toEqual([]);
    expect(done.dangers).toEqual([{ label: expect.stringContaining("12/21"), handled: "1時間" }]);
    expect(done.handledDay).toBe("12/21");
    expect(done.waitLabel).toBe("なし");
  });

  it("古い対応ずみは一覧に出さず、開いたところには残す", () => {
    const c = make("a", { holds: [hold("h1", 15 * DAY, { danger: true, pending: false, resolvedAt: ago(14 * DAY) })] });
    expect(c.handledDay).toBeNull();
    expect(c.dangers).toHaveLength(1);
  });

  it("新しい危険な相談に対応ずみでも、前のものが残っていれば危険のまま", () => {
    const c = make("a", { holds: [hold("new", 2, { danger: true, pending: false, resolvedAt: ago(1) }), hold("old", 30, { danger: true })] });
    expect(c.concerns).toEqual(["danger", "wait"]);
    expect(c.dangers.map((d) => d.handled)).toEqual([null, "1時間"]);
    expect(c.handledDay).toBeNull();
  });

  it("待ち時間は1日から、使っていないのは10日から", () => {
    expect(make("a", { holds: [hold("h", 23)] }).concerns).toEqual([]);
    expect(make("a", { holds: [hold("h", 24)] }).concerns).toEqual(["wait"]);
    expect(make("a", { lastUsedAt: ago(9 * DAY) }).concerns).toEqual([]);
    expect(make("a", { lastUsedAt: ago(10 * DAY) }).concerns).toEqual(["unused"]);
  });

  it("一度も使っていない人は、追加した日から数える", () => {
    expect(make("a", { lastUsedAt: null, createdAt: ago(3 * DAY) }).concerns).toEqual([]);
    expect(make("a", { lastUsedAt: null })).toMatchObject({ concerns: ["unused"], usedLabel: "まだ使っていない" });
  });
});

describe("相談者の並べ替えとしぼりこみ", () => {
  const clients = [
    make("ふつう"),
    make("対応中", { holds: [hold("h1", 5)] }),
    make("使ってない", { lastUsedAt: ago(20 * DAY), salonId: "s2", salonName: "ことばの庭" }),
    make("長い待ち", { holds: [hold("h2", 50)], lastUsedAt: ago(12 * DAY) }),
    make("危険", { holds: [hold("h3", 1, { danger: true })], salonId: "s2", salonName: "ことばの庭" }),
  ];
  const names = (f: Partial<ClientFilter>) => selectClients(clients, { concern: "ALL", salonId: "", query: "", sort: "concern", ...f }).map((c) => c.name);

  it("気にかけたい順", () => expect(names({})).toEqual(["危険", "長い待ち", "使ってない", "対応中", "ふつう"]));
  it("長く待っている順", () => expect(names({ sort: "wait" }).slice(0, 3)).toEqual(["長い待ち", "対応中", "危険"]));
  it("使っていない順", () => expect(names({ sort: "unused" }).slice(0, 2)).toEqual(["使ってない", "長い待ち"]));
  it("サロンごとにまとめ、その中は気にかけたい順", () => {
    const got = names({ sort: "salon" });
    expect(got.filter((n) => ["危険", "使ってない"].includes(n))).toEqual(["危険", "使ってない"]);
    expect(Math.abs(got.indexOf("危険") - got.indexOf("使ってない"))).toBe(1);
    expect(got.filter((n) => !["危険", "使ってない"].includes(n))).toEqual(["長い待ち", "対応中", "ふつう"]);
  });
  it("しぼりこみは、あてはまる人を全部出す", () => {
    expect(names({ concern: "unused" })).toEqual(["長い待ち", "使ってない"]);
    expect(names({ salonId: "s2", concern: "danger" })).toEqual(["危険"]);
    expect(names({ query: " 待ち " })).toEqual(["長い待ち"]);
  });
});

describe("先生に送る文章", () => {
  it("名前は入れず、見てほしい画面のリンクを付ける", () => {
    const text = messageAboutClient(make("さくら", { holds: [hold("old", 30), hold("d", 2, { danger: true })] }), "https://example.com");
    expect(text).toContain("急ぎで見てほしい相談");
    expect(text).toContain("https://example.com/s/queue?id=d");
    expect(text).not.toContain("さくら");
  });
  it("使っていない人は、その人のページへ。気にかけることがなければ空", () => {
    expect(messageAboutClient(make("a", { lastUsedAt: ago(11 * DAY) }), "")).toContain("/s/clients/a");
    expect(messageAboutClient(make("a"), "")).toBe("");
  });
});
