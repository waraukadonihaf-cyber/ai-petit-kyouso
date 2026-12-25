// ホームの「返事です」の行を、DBを使って試す。flow.test.ts と同じく TEST_DATABASE_URL があるときだけ動く。
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));

describe.skipIf(!enabled)("まだ見ていない返事", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let digest: typeof import("@/lib/chatMessages");
  let salonId = "";
  let clientId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/db"));
    digest = await import("@/lib/chatMessages");
  });

  beforeEach(async () => {
    salonId = (await prisma.salon.create({ data: { name: "返事試験", supporterName: "はるか先生" } })).id;
    clientId = (await prisma.user.create({ data: { name: "ゆき", role: "CLIENT", salonId } })).id;
  });

  const say = (sender: "CLIENT" | "SUPPORTER" | "SYSTEM", body: string, minute: number) =>
    prisma.message.create({ data: { salonId, clientId, sender, body, createdAt: new Date(Date.UTC(2026, 11, 20, 1, minute)) } });
  const unread = async () => {
    const me = await prisma.user.findUniqueOrThrow({ where: { id: clientId } });
    return (await digest.unreadReplies(me)).map((m) => m.body);
  };

  it("見るまで残り、見たら消え、次の返事でまた出る", async () => {
    await say("CLIENT", "相談", 1);
    await say("SYSTEM", "窓口の案内", 2);
    expect(await unread()).toEqual([]);
    const first = await say("SUPPORTER", "返事1", 3);
    expect(await unread()).toEqual(["返事1"]);
    await digest.markSeenUpTo(clientId, first.id);
    expect(await unread()).toEqual([]);
    const second = await say("SUPPORTER", "返事2", 4);
    expect(await unread()).toEqual(["返事2"]);
    await digest.markSeenUpTo(clientId, second.id);
    // 古い画面が残っていても、前にはもどらない
    await digest.markSeenUpTo(clientId, first.id);
    expect(await unread()).toEqual([]);
  });

  it("ほかの人のやりとりのIDでは変わらない", async () => {
    const reply = await say("SUPPORTER", "返事", 1);
    const other = await prisma.user.create({ data: { name: "ほか", role: "CLIENT", salonId } });
    await digest.markSeenUpTo(other.id, reply.id);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: other.id } })).chatSeenAt).toBeNull();
    expect(await unread()).toEqual(["返事"]);
  });
});
