import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { publishedIdeas } from "@/lib/ideaData";
import { IdeaListView } from "@/components/client/IdeaListView";

export default async function ClientIdeas({ searchParams }: PageProps<"/c/ideas">) {
  const me = await requireSalonUser("CLIENT");
  const [salon, all] = await Promise.all([prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }), publishedIdeas(me.salonId)]);
  return <IdeaListView base={CLIENT_BASE} by={salon.supporterName} all={all} sp={await searchParams} />;
}
