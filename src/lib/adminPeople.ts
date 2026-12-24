import type { Role } from "@prisma/client";
import { prisma } from "./db";

/** none：IDとパスワードをまだ決めていない／sent：出したリンクがまだ開かれていない／ok：登録ずみ */
export type LoginState = "none" | "sent" | "ok";

export type AdminPerson = {
  id: string;
  name: string;
  role: Role;
  salonName: string;
  loginId: string | null;
  registered: boolean;
  state: LoginState;
};

/** 運営・先生・相談者の全員。登録が終わっていない人を先に出す */
export async function adminPeople(): Promise<AdminPerson[]> {
  const [users, waiting] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, name: true, role: true, loginId: true, passwordHash: true, salon: { select: { name: true } } },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    }),
    prisma.loginToken.findMany({
      where: { purpose: "staff", usedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { userId: true },
    }),
  ]);
  const sent = new Set(waiting.map((t) => t.userId));
  return users
    .map((u) => {
      const registered = !!u.loginId && !!u.passwordHash;
      return {
        id: u.id,
        name: u.name,
        role: u.role,
        salonName: u.salon?.name ?? "",
        loginId: u.loginId,
        registered,
        state: (sent.has(u.id) ? "sent" : registered ? "ok" : "none") as LoginState,
      };
    })
    .sort((a, b) => Number(a.registered) - Number(b.registered));
}
