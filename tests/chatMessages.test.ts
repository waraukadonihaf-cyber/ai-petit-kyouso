// 相談の画面に出すやりとりを、DBを使って試す。flow.test.ts と同じく TEST_DATABASE_URL があるときだけ動く。
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));

describe.skipIf(!enabled)("相談の画面に出すやりとり", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let chatMessages: typeof import("@/lib/chatMessages").chatMessages;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/db"));
    ({ chatMessages } = await import("@/lib/chatMessages"));
  });

  it("新しいほうから出し、数を増やすと前の話も出る", async () => {
    const salon = await prisma.salon.create({ data: { name: "相談試験", supporterName: "はるか先生" } });
    const client = await prisma.user.create({ data: { role: "CLIENT", name: "さくら", salonId: salon.id } });
    const start = Date.now();
    await prisma.message.createMany({
      data: Array.from({ length: 205 }, (_, i) => ({
        salonId: salon.id,
        clientId: client.id,
        sender: "CLIENT" as const,
        body: String(i),
        createdAt: new Date(start + i * 1000),
      })),
    });
    const me = { id: client.id, salonId: salon.id };
    const from = (n: number) => Array.from({ length: 205 - n }, (_, i) => String(i + n));
    const first = await chatMessages(me);
    expect(first.messages.map((m) => m.body)).toEqual(from(155));
    expect(first.hasOlder).toBe(true);
    const all = await chatMessages(me, 205);
    expect(all.messages.map((m) => m.body)).toEqual(from(0));
    expect(all.hasOlder).toBe(false);
  });
});
