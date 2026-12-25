import { notFound } from "next/navigation";
import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { publishedIdea } from "@/lib/ideaData";
import { IdeaView } from "@/components/client/IdeaView";

export default async function LookIdea({ params }: PageProps<"/look/ideas/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const found = await publishedIdea(me.salonId, id);
  if (!found) notFound();
  return <IdeaView idea={found.idea} no={found.idea.no} next={found.next} by={found.by} base={LOOK_BASE} />;
}
