import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { DRAFTING, DRAFT_MAX_MS } from "./consult";
import { now } from "./time";

type Who = { role: string; id: string; salonId: string | null };

/** やりとりが変わったかを見分ける短い文字。相談者は自分の、先生はサロン全体のやりとりを見る */
export async function chatStamp(me: Who): Promise<string> {
  const where = me.role === "CLIENT" ? { clientId: me.id } : { salonId: me.salonId ?? "" };
  const waiting: Prisma.HoldItemWhereInput = { ...where, status: "PENDING" };
  const [last, pending, drafting] = await Promise.all([
    prisma.message.findFirst({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: { id: true } }),
    prisma.holdItem.count({ where: waiting }),
    prisma.holdItem.count({ where: { ...waiting, aiMode: DRAFTING, createdAt: { gt: new Date(now() - DRAFT_MAX_MS) } } }),
  ]);
  return `${last?.id ?? ""}.${pending}.${drafting}`;
}
