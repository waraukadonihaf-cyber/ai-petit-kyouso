import { beforeAll, describe, expect, it } from "vitest";
import { inviteDaysLeft, inviteExpiry, inviteGroup, inviteMessage, inviteStatus, searchInvites, selectInvites, sortsFor, type Invite } from "@/lib/invites";

const make = (id: string, over: Partial<Invite> = {}): Invite => ({
  id, label: id, memo: "", group: "waiting", daysLeft: 5, createdAt: 0, expiresAt: 0, createdLabel: "", untilLabel: "", client: null, ...over,
});

describe("招待リンクの一覧", () => {
  it("期限は14日後の日本時間の終わり", () => {
    const now = Date.parse("2026-12-24T16:00:00Z"); // 日本では12/25の1時
    const end = inviteExpiry(now);
    expect(end.toISOString()).toBe("2027-01-08T14:59:59.000Z");
    expect(inviteDaysLeft(end, now)).toBe(14);
    expect(inviteDaysLeft(end, end.getTime() - 1000)).toBe(0);
    expect(inviteDaysLeft(end, end.getTime())).toBe(-1);
  });

  it("状態のことば", () => {
    const say = (daysLeft: number) => inviteStatus({ group: "waiting", daysLeft, client: null });
    expect(say(-1)).toEqual({ text: "期限が切れました", tone: "over" });
    expect(say(0)).toEqual({ text: "今日まで", tone: "soon" });
    expect(say(3).tone).toBe("soon");
    expect(say(4)).toEqual({ text: "あと4日", tone: "ok" });
    expect(inviteGroup({ usedAt: new Date(), revokedAt: new Date() })).toBe("done");
    expect(inviteGroup({ usedAt: null, revokedAt: new Date() })).toBe("stopped");
  });

  it("分けて並べ替える", () => {
    const list = [
      make("い", { createdAt: 1, expiresAt: 30 }),
      make("", { createdAt: 2, expiresAt: 10 }),
      make("あ", { createdAt: 3, expiresAt: 20 }),
      make("済", { group: "done" }),
    ];
    const ids = (s: Parameters<typeof selectInvites>[2]) => selectInvites(list, "waiting", s).map((i) => i.id);
    expect(ids("due")).toEqual(["", "あ", "い"]);
    expect(ids("new")).toEqual(["あ", "", "い"]);
    expect(ids("old")).toEqual(["い", "", "あ"]);
    expect(ids("late")).toEqual(["い", "あ", ""]);
    expect(ids("name")).toEqual(["あ", "い", ""]);
    expect(ids("nameBack")).toEqual(["い", "あ", ""]);
    expect(sortsFor("done")).not.toContain("due");
  });

  it("名前・メモ・登録した人で探す", () => {
    const list = [make("タナカさん", { memo: "LINEで送った" }), make("山本さん", { memo: "お茶会" }), make("Aさん", { client: { id: "c", name: "さくら" } })];
    const ids = (q: string) => searchInvites(list, q).map((i) => i.id);
    expect(ids("たなか")).toEqual(["タナカさん"]);
    expect(ids("ｌｉｎｅ")).toEqual(["タナカさん"]);
    expect(ids("さくら")).toEqual(["Aさん"]);
    expect(ids("山本　お茶会")).toEqual(["山本さん"]);
    expect(ids("山本 LINE")).toEqual([]);
    expect(ids(" ")).toHaveLength(3);
  });

  it("送る文", () => {
    expect(inviteMessage("はるかサロン", "1月8日")).toBe("こんにちは。はるかサロンの登録リンクをお送りします。1月8日まで使えます。");
  });
});

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url || !/test/.test(url))("招待リンクの出し直し", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let tokens: typeof import("@/lib/tokens");
  let hashToken: typeof import("@/lib/auth").hashToken;
  let salonId = "";
  let otherId = "";
  let me = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/db"));
    ({ hashToken } = await import("@/lib/auth"));
    tokens = await import("@/lib/tokens");
    salonId = (await prisma.salon.create({ data: { name: "招待", supporterName: "先生" } })).id;
    otherId = (await prisma.salon.create({ data: { name: "別", supporterName: "先生" } })).id;
    me = (await prisma.user.create({ data: { name: "先生", role: "SUPPORTER", salonId } })).id;
  });

  const find = (link: string) => prisma.loginToken.findUnique({ where: { tokenHash: hashToken(link.split("/").pop()!) } });

  it("前のリンクは使えなくなり、送る相手とメモは残る。止めたものも生き返る", async () => {
    const first = await tokens.issueInviteLink(salonId, me, "Aさん", "LINEで送った");
    const row = (await find(first.link))!;
    await prisma.loginToken.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
    const next = (await tokens.reissueInviteLink(row.id, salonId, me))!;
    expect(await find(first.link)).toBeNull();
    expect(await find(next.link)).toMatchObject({ id: row.id, label: "Aさん", memo: "LINEで送った", revokedAt: null });
  });

  it("登録ずみの人と、ほかのサロンのリンクは出し直せない", async () => {
    const { link } = await tokens.issueInviteLink(salonId, me, "Bさん");
    const row = (await find(link))!;
    expect(await tokens.reissueInviteLink(row.id, otherId, me)).toBeNull();
    await prisma.loginToken.update({ where: { id: row.id }, data: { usedAt: new Date() } });
    expect(await tokens.reissueInviteLink(row.id, salonId, me)).toBeNull();
    expect(await find(link)).not.toBeNull();
  });
});
