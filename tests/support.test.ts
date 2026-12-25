// 先生の数字・返事の目安・運営のひとことを、DBを使って試す。TEST_DATABASE_URL があるときだけ動く。
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));
const HOUR = 3600_000;
const ago = (hours: number) => new Date(Date.now() - hours * HOUR);

describe.skipIf(!enabled)("先生の支えた数字と、運営のひとこと", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let support: typeof import("@/lib/support");
  let notes: typeof import("@/lib/opsNotes");
  let salonId = "";
  let other = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/db"));
    support = await import("@/lib/support");
    notes = await import("@/lib/opsNotes");
  });
  beforeEach(async () => {
    await prisma.$executeRawUnsafe('TRUNCATE "Salon","User" CASCADE');
    [salonId, other] = await Promise.all(["A", "B"].map(async (name) => (await prisma.salon.create({ data: { name, supporterName: "先生" } })).id));
  });

  const client = async (salon = salonId) => (await prisma.user.create({ data: { name: "人", role: "CLIENT", salonId: salon } })).id;
  const reply = (clientId: string, hours: number, salon = salonId) =>
    prisma.message.create({ data: { salonId: salon, clientId, sender: "SUPPORTER", body: "返事", createdAt: ago(hours) } });
  const ask = async (clientId: string, hours: number, took: number | null) => {
    const m = await prisma.message.create({ data: { salonId, clientId, sender: "CLIENT", body: "相談", createdAt: ago(hours) } });
    await prisma.holdItem.create({
      data: { salonId, clientId, messageId: m.id, reason: "NONE", aiReason: "NONE", level: 0, draft: "", aiMode: "mock", createdAt: ago(hours), ...(took !== null && { status: "DONE", resolvedAt: ago(hours - took) }) },
    });
  };

  it("人数は、同じ人への何通かを1人と数え、ほかのサロンと混ざらない", async () => {
    const [a, b, c] = [await client(), await client(), await client(other)];
    await Promise.all([reply(a, 1), reply(a, 2), reply(b, 3), reply(a, 200), reply(c, 1, other)]);
    const of = await support.supportBySalon();
    expect(of(salonId)).toEqual({ people: 2, before: 1, withinDay: null, each: null });
    expect(of(other).people).toBe(1);
    expect((await support.supportBySalon(salonId))(salonId).people).toBe(2);
  });

  it("目安より長く待っている人には、目安を出さない", async () => {
    const a = await client();
    for (let i = 0; i < 5; i++) await ask(a, 100, 5);
    expect(await support.usualReply(salonId, ago(1))).toBe("6時間");
    expect(await support.usualReply(salonId, ago(7))).toBeNull();
    expect(await support.usualReply(other, ago(1))).toBeNull();
  });

  it("ひとことが先生のホームに出て、返事は運営が読むまで残る", async () => {
    expect(await notes.noteForHome(salonId)).toBeNull();
    expect(await notes.addNote(salonId, "ops", true, "  ")).toBe(false);
    await notes.addNote(salonId, "ops", true, "ひとこと");
    expect(await notes.noteForHome(salonId)).toMatchObject({ body: "ひとこと", replied: false });
    expect(await notes.noteForHome(other)).toBeNull();
    await notes.addNote(salonId, "sensei", false, "助かります");
    expect((await notes.noteForHome(salonId))?.replied).toBe(true);
    expect((await notes.unreadFromSupporters()).map((n) => n.body)).toEqual(["助かります"]);
    await notes.addNote(salonId, "ops", true, "よかったです");
    expect(await notes.unreadFromSupporters()).toEqual([]);
    expect((await notes.noteForHome(salonId))?.replied).toBe(false);
    expect((await notes.recentNotes())(salonId)).toHaveLength(3);
  });
});
