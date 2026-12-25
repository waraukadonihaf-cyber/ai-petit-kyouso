import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { publishedIdeas } from "@/lib/ideaData";
import { IdeaListView } from "@/components/client/IdeaListView";

export default async function ClientIdeas({ searchParams }: PageProps<"/c/ideas">) {
  const me = await requireSalonUser("CLIENT");
  const [salon, all, views] = await Promise.all([prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }), publishedIdeas(me.salonId), prisma.ideaView.findMany({ where: { clientId: me.id }, select: { ideaId: true } })]);
  return <IdeaListView base={CLIENT_BASE} by={salon.supporterName} all={all} seen={new Set(views.map((v) => v.ideaId))} sp={await searchParams} />;
}
