import { requireSalonUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { publishedIdeas } from "@/lib/ideaData";
import { IdeaListView } from "@/components/client/IdeaListView";

/** 相談者の「教材」の最初のページ。1つずつの中身は、先生の教材のページで確かめられる */
export default async function LookIdeas() {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, all] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, select: { supporterName: true } }),
    publishedIdeas(me.salonId),
  ]);
  return <IdeaListView by={salon.supporterName} all={all} seen={new Set()} sp={{}} />;
}
