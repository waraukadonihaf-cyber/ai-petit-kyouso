import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { ClientFrame } from "@/components/client/ClientFrame";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const me = await requireSalonUser("CLIENT");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });
  return (
    <ClientFrame base={CLIENT_BASE} salonName={salon.name}>
      {children}
    </ClientFrame>
  );
}
