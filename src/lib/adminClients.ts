import { prisma } from "./db";
import { clientWatch, type ClientSource, type ClientWatch } from "./clientWatch";
import { now } from "./time";

/** 全サロンの相談者の様子。相談の本文は読み出さない */
export async function adminClients(): Promise<ClientWatch[]> {
  const [users, holds, messages, works] = await Promise.all([
    prisma.user.findMany({
      where: { role: "CLIENT" },
      select: { id: true, name: true, createdAt: true, lastUsedAt: true, salon: { select: { id: true, name: true, supporterName: true } } },
    }),
    prisma.holdItem.findMany({
      where: { OR: [{ status: "PENDING" }, { danger: true }] },
      select: { id: true, clientId: true, danger: true, status: true, createdAt: true, resolvedAt: true },
    }),
    prisma.message.groupBy({ by: ["clientId"], where: { sender: "CLIENT" }, _max: { createdAt: true } }),
    prisma.workEntry.groupBy({ by: ["clientId"], _max: { createdAt: true } }),
  ]);

  const holdsOf = new Map<string, ClientSource["holds"]>();
  for (const { clientId, status, ...h } of holds) {
    holdsOf.set(clientId, [...(holdsOf.get(clientId) ?? []), { ...h, pending: status === "PENDING" }]);
  }
  const wrote = new Map<string, Date>();
  for (const { clientId, _max } of [...messages, ...works]) {
    const before = wrote.get(clientId);
    if (_max.createdAt && (!before || before < _max.createdAt)) wrote.set(clientId, _max.createdAt);
  }

  const at = now();
  return users.map(({ salon, ...u }) =>
    clientWatch(
      {
        ...u,
        salonId: salon?.id ?? "",
        salonName: salon?.name ?? "",
        supporterName: salon?.supporterName ?? "",
        holds: holdsOf.get(u.id) ?? [],
        lastWroteAt: wrote.get(u.id) ?? null,
      },
      at,
    ),
  );
}
