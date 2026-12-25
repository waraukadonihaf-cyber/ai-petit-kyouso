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

  it("200通を超えても、新しいものが古い順に並んで出る", async () => {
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
    const bodies = (await chatMessages({ id: client.id, salonId: salon.id })).map((m) => m.body);
    expect(bodies).toEqual(Array.from({ length: 200 }, (_, i) => String(i + 5)));
  });
});
