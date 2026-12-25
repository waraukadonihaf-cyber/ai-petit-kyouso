import type { Sender } from "@prisma/client";
import { prisma } from "./db";
import { sortBoard, type BoardPerson } from "./clientBoard";
import { clientStatus } from "./clientStatus";

type LastTalk = { clientId: string; sender: Sender; body: string; createdAt: Date };
/** last は最後のやりとりの書き出し、waitingCount は返事を待っている相談の数 */
export type ListedClient = BoardPerson & { id: string; name: string; last: string; waitingCount: number };

/** 先生のサロンの相談者を、状態つきで集める */
export async function listClients(salonId: string, q = ""): Promise<ListedClient[]> {
  const [clients, wrote, talked] = await Promise.all([
    prisma.user.findMany({
      where: { salonId, role: "CLIENT", ...(q ? { OR: [{ name: { contains: q } }, { concern: { contains: q } }] } : {}) },
      include: {
        holdItems: { where: { status: "PENDING" }, select: { reason: true, createdAt: true }, orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.message.groupBy({ by: ["clientId"], where: { salonId, sender: "CLIENT" }, _max: { createdAt: true } }),
    // 1人につき最後の1件だけを取る
    prisma.$queryRaw<LastTalk[]>`
      SELECT DISTINCT ON ("clientId") "clientId", sender, body, "createdAt"
      FROM "Message" WHERE "salonId" = ${salonId} AND sender <> 'SYSTEM'
      ORDER BY "clientId", "createdAt" DESC`,
  ]);
  const lastBy = new Map(wrote.map((m) => [m.clientId, m._max.createdAt]));
  const talkBy = new Map(talked.map((m) => [m.clientId, m]));
  return sortBoard(
    clients.map((c) => {
      const last = lastBy.get(c.id) ?? null;
      const lastTalk = talkBy.get(c.id) ?? null;
      return {
        id: c.id,
        name: c.name,
        last: lastTalk ? `${lastTalk.sender === "CLIENT" ? "" : lastTalk.sender === "AI" ? "分身：" : "先生："}${[...lastTalk.body].slice(0, 100).join("")}` : "まだ相談はありません",
        waitingCount: c.holdItems.length,
        createdAt: c.createdAt,
        status: clientStatus(c, c.holdItems, lastTalk),
        waitingSince: c.holdItems[0]?.createdAt ?? null,
        lastWroteAt: last,
        lastTalkAt: lastTalk?.createdAt ?? null,
      };
    }),
  );
}
