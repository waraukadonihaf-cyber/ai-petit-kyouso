import type { Role } from "@prisma/client";
import { prisma } from "./db";
import { dayLabel, daysSince } from "./time";

/** none：IDとパスワードをまだ決めていない／sent：出したリンクがまだ開かれていない／ok：登録ずみ */
export type LoginState = "none" | "sent" | "ok";

export type AdminPerson = {
  id: string;
  name: string;
  role: Role;
  salonId: string;
  salonName: string;
  loginId: string | null;
  registered: boolean;
  state: LoginState;
  createdAt: number;
  createdLabel: string;
  lastUsedAt: number | null;
  lastUsedDays: number | null; // 何日前に使ったか（日本時間の日付で数える）
};

/** 運営・先生・相談者の全員。追加が新しい順 */
export async function adminPeople(): Promise<AdminPerson[]> {
  const [users, waiting] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, name: true, role: true, loginId: true, passwordHash: true, createdAt: true, lastUsedAt: true, salonId: true, salon: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.loginToken.findMany({
      where: { purpose: "staff", usedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { userId: true },
    }),
  ]);
  const sent = new Set(waiting.map((t) => t.userId));
  return users.map((u) => {
    const registered = !!u.loginId && !!u.passwordHash;
    return {
      id: u.id,
      name: u.name,
      role: u.role,
      salonId: u.salonId ?? "",
      salonName: u.salon?.name ?? "",
      loginId: u.loginId,
      registered,
      state: sent.has(u.id) ? "sent" : registered ? "ok" : "none",
      createdAt: u.createdAt.getTime(),
      createdLabel: dayLabel(u.createdAt),
      lastUsedAt: u.lastUsedAt?.getTime() ?? null,
      lastUsedDays: u.lastUsedAt && daysSince(u.lastUsedAt),
    };
  });
}
