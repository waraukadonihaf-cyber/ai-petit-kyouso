import type { Role } from "@prisma/client";
import { prisma } from "./db";
import { baseUrl, hashToken, newToken } from "./auth";

const DAY = 24 * 60 * 60 * 1000;

export const STAFF_LINK_DAYS = 30;

/** ログインリンク（30日間、何度でも使える） */
export async function issueStaffLink(userId: string, createdById: string, label = "") {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const token = newToken();
  await prisma.loginToken.create({
    data: {
      tokenHash: hashToken(token),
      purpose: "staff",
      role: user.role,
      salonId: user.salonId,
      userId: user.id,
      label,
      expiresAt: new Date(Date.now() + STAFF_LINK_DAYS * DAY),
      createdById,
    },
  });
  return `${baseUrl()}/enter/${token}`;
}

/** 相談者の招待リンク（14日間、一度きり） */
export async function issueInviteLink(salonId: string, createdById: string, label = "") {
  const token = newToken();
  await prisma.loginToken.create({
    data: {
      tokenHash: hashToken(token),
      purpose: "invite",
      role: "CLIENT" as Role,
      salonId,
      label,
      expiresAt: new Date(Date.now() + 14 * DAY),
      createdById,
    },
  });
  return `${baseUrl()}/c/invite/${token}`;
}

export function tokenState(t: { revokedAt: Date | null; usedAt: Date | null; expiresAt: Date; purpose: string }) {
  if (t.revokedAt) return "無効にした";
  if (t.purpose === "invite" && t.usedAt) return "使用済み";
  if (t.expiresAt < new Date()) return "期限切れ";
  return "有効";
}
