import { prisma } from "./db";
import { sortBoard, type BoardPerson } from "./clientBoard";
import { clientStatus } from "./clientStatus";

export type ListedClient = BoardPerson & { id: string; name: string; concern: string; moods: number[] };

/** 先生のサロンの相談者を、状態つきで集める */
export async function listClients(salonId: string, q = ""): Promise<ListedClient[]> {
  const [clients, wrote, talked] = await Promise.all([
    prisma.user.findMany({
      where: { salonId, role: "CLIENT", ...(q ? { OR: [{ name: { contains: q } }, { concern: { contains: q } }] } : {}) },
      include: {
        holdItems: { where: { status: "PENDING" }, select: { reason: true, createdAt: true }, orderBy: { createdAt: "asc" } },
        workEntries: { where: { mood: { not: null } }, select: { mood: true }, orderBy: { createdAt: "desc" }, take: 7 },
      },
    }),
    prisma.message.groupBy({ by: ["clientId"], where: { salonId, sender: "CLIENT" }, _max: { createdAt: true } }),
    prisma.message.groupBy({ by: ["clientId"], where: { salonId, sender: { not: "SYSTEM" } }, _max: { createdAt: true } }),
  ]);
  const lastBy = new Map(wrote.map((m) => [m.clientId, m._max.createdAt]));
  const talkBy = new Map(talked.map((m) => [m.clientId, m._max.createdAt]));
  return sortBoard(
    clients.map((c) => {
      const last = lastBy.get(c.id) ?? null;
      const lastTalk = talkBy.get(c.id) ?? null;
      return {
        id: c.id,
        name: c.name,
        concern: c.concern,
        createdAt: c.createdAt,
        status: clientStatus(c, c.holdItems, lastTalk ? { createdAt: lastTalk } : null),
        waitingSince: c.holdItems[0]?.createdAt ?? null,
        lastWroteAt: last,
        lastTalkAt: lastTalk,
        moods: c.workEntries.map((w) => w.mood!).reverse(),
      };
    }),
  );
}
