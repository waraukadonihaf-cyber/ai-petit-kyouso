import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { MyPageView } from "@/components/client/MyPageView";

export default async function ClientAccountPage() {
  const me = await requireSalonUser("CLIENT");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, select: { supporterName: true } });
  return <MyPageView base={CLIENT_BASE} name={me.name} diagnosis={me.diagnosis} supporterName={salon.supporterName} registered={Boolean(me.loginId && me.passwordHash)} />;
}
