import { requireSalonUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LOOK_BASE } from "@/lib/clientBase";
import { publishedIdeas } from "@/lib/ideaData";
import { IdeaListView } from "@/components/client/IdeaListView";

export default async function LookIdeas({ searchParams }: PageProps<"/look/ideas">) {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, all] = await Promise.all([prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, select: { supporterName: true } }), publishedIdeas(me.salonId)]);
  return <IdeaListView base={LOOK_BASE} by={salon.supporterName} all={all} seen={new Set()} sp={await searchParams} />;
}
