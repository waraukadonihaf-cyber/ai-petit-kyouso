import type { Role } from "@prisma/client";
import { prisma } from "./db";
import { baseUrl, hashToken, newToken } from "./auth";
import { inviteExpiry } from "./invites";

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

const inviteUrl = (token: string) => `${baseUrl()}/c/invite/${token}`;

/** 相談者の招待リンク（14日後の終わりまで、一度きり） */
export async function issueInviteLink(salonId: string, createdById: string, label = "", memo = "") {
  const token = newToken();
  const expiresAt = inviteExpiry();
  await prisma.loginToken.create({
    data: { tokenHash: hashToken(token), purpose: "invite", role: "CLIENT" as Role, salonId, label, memo, expiresAt, createdById },
  });
  return { link: inviteUrl(token), expiresAt };
}

/** 招待リンクを出し直す。前のリンクは使えなくなり、送る相手とメモは残る。登録ずみなら null */
export async function reissueInviteLink(id: string, salonId: string, createdById: string) {
  const token = newToken();
  const expiresAt = inviteExpiry();
  const { count } = await prisma.loginToken.updateMany({
    where: { id, salonId, purpose: "invite", usedAt: null },
    data: { tokenHash: hashToken(token), expiresAt, revokedAt: null, createdAt: new Date(), createdById },
  });
  return count === 1 ? { link: inviteUrl(token), expiresAt } : null;
}

export function tokenState(t: { revokedAt: Date | null; usedAt: Date | null; expiresAt: Date; purpose: string }) {
  if (t.revokedAt) return "無効にした";
  if (t.purpose === "invite" && t.usedAt) return "使用済み";
  if (t.expiresAt < new Date()) return "期限切れ";
  return "有効";
}
