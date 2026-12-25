import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { publishedIdeas } from "@/lib/ideaData";
import { lookSalon } from "@/lib/lookSample";
import { IdeaListView } from "@/components/client/IdeaListView";

export default async function LookIdeas({ searchParams }: PageProps<"/look/ideas">) {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, all] = await Promise.all([lookSalon(me.salonId), publishedIdeas(me.salonId)]);
  return <IdeaListView base={LOOK_BASE} by={salon.supporterName} all={all} seen={new Set()} sp={await searchParams} />;
}
