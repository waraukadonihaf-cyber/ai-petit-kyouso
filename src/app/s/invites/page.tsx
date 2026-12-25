import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { inviteDaysLeft, inviteGroup } from "@/lib/invites";
import { fmtDay } from "@/lib/labels";
import { InviteList } from "./InviteList";

export default async function InvitesPage() {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, tokens] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, select: { name: true } }),
    prisma.loginToken.findMany({
      where: { salonId: me.salonId, purpose: "invite" },
      include: { user: { select: { id: true, name: true } } },
    }),
  ]);

  return (
    <InviteList
      salonName={salon.name}
      invites={tokens.map((t) => ({
        id: t.id,
        label: t.label,
        memo: t.memo,
        group: inviteGroup(t),
        daysLeft: inviteDaysLeft(t.expiresAt),
        createdAt: t.createdAt.getTime(),
        expiresAt: t.expiresAt.getTime(),
        createdLabel: fmtDay(t.createdAt),
        untilLabel: fmtDay(t.expiresAt),
        client: t.user,
      }))}
    />
  );
}
