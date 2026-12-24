import { notFound } from "next/navigation";
import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { publishedIdea } from "@/lib/ideaData";
import { IdeaView } from "@/components/client/IdeaView";

export default async function LookIdea({ params }: PageProps<"/look/ideas/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const idea = await publishedIdea(me.salonId, id);
  if (!idea) notFound();
  return <IdeaView idea={idea} by={idea.salon.supporterName} base={LOOK_BASE} />;
}
