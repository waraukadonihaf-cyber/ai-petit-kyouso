import { prisma } from "./db";
import { byConcern, salonStatus, type SalonStatus } from "./salonStatus";
import { now } from "./time";

/** 全サロンの状況を、気にかけたい順に */
export async function adminSalons(): Promise<SalonStatus[]> {
  const [salons, pending, alerts, replies, messages, works] = await Promise.all([
    prisma.salon.findMany({
      select: {
        id: true,
        name: true,
        supporterName: true,
        phase1HoldAll: true,
        showAiNote: true,
        users: { where: { role: "CLIENT" }, select: { id: true, name: true, createdAt: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.holdItem.findMany({ where: { status: "PENDING" }, select: { salonId: true, clientId: true, createdAt: true } }),
    prisma.notification.groupBy({ by: ["salonId"], where: { readAt: null }, _count: true }),
    prisma.message.groupBy({ by: ["salonId"], where: { sender: "SUPPORTER" }, _max: { createdAt: true } }),
    prisma.message.groupBy({ by: ["clientId"], where: { sender: "CLIENT" }, _max: { createdAt: true } }),
    prisma.workEntry.groupBy({ by: ["clientId"], _max: { createdAt: true } }),
  ]);

  const wrote = new Map<string, Date>();
  for (const { clientId, _max } of [...messages, ...works]) {
    const before = wrote.get(clientId);
    if (_max.createdAt && (!before || before < _max.createdAt)) wrote.set(clientId, _max.createdAt);
  }

  const at = now();
  return salons
    .map(({ users, ...s }) =>
      salonStatus(
        {
          ...s,
          clients: users,
          pending: pending.filter((p) => p.salonId === s.id),
          unreadAlerts: alerts.find((a) => a.salonId === s.id)?._count ?? 0,
          lastReplyAt: replies.find((r) => r.salonId === s.id)?._max.createdAt ?? null,
        },
        wrote,
        at,
      ),
    )
    .sort(byConcern);
}
