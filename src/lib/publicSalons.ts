import { prisma } from "./db";

/** トップページに載せるサロン（先生が「載せる」にしたものだけ）。相談者の人数つき */
export async function publicSalons() {
  const salons = await prisma.salon.findMany({
    where: { isPublic: true },
    select: {
      id: true,
      name: true,
      supporterName: true,
      category: true,
      catchphrase: true,
      intro: true,
      dailyWork: true,
      createdAt: true,
      photo: { select: { updatedAt: true } },
      _count: { select: { users: { where: { role: "CLIENT" } } } },
    },
    orderBy: { createdAt: "desc" },
  });
  return salons.map(({ _count, ...s }) => ({ ...s, members: _count.users }));
}
