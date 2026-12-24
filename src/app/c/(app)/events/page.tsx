import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { EventsView } from "@/components/client/EventsView";

const NOTICE: Record<string, string> = {
  ok: "申し込みました。",
  full: "満席のため申し込めませんでした。",
  gone: "この予定は終了したか、取りやめになりました。",
  left: "申し込みを取り消しました。",
};

export default async function EventsPage({ searchParams }: PageProps<"/c/events">) {
  const me = await requireSalonUser("CLIENT");
  const sp = await searchParams;
  const [salon, events] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.event.findMany({
      where: { salonId: me.salonId, cancelledAt: null, startsAt: { gt: new Date() } },
      include: { entries: { select: { clientId: true } } },
      orderBy: { startsAt: "asc" },
    }),
  ]);
  const notice = typeof sp.event === "string" ? NOTICE[sp.event] : undefined;

  return <EventsView base={CLIENT_BASE} me={me} salon={salon} events={events} notice={notice} />;
}
