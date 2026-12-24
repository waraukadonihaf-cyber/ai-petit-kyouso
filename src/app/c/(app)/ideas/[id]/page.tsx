import { notFound } from "next/navigation";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { publishedIdea } from "@/lib/ideaData";
import { IdeaView } from "@/components/client/IdeaView";
import { MarkViewed } from "./MarkViewed";

export default async function ClientIdea({ params }: PageProps<"/c/ideas/[id]">) {
  const me = await requireSalonUser("CLIENT");
  const { id } = await params;
  const idea = await publishedIdea(me.salonId, id);
  if (!idea) notFound();
  return (
    <>
      <MarkViewed ideaId={idea.id} />
      <IdeaView idea={idea} by={idea.salon.supporterName} base={CLIENT_BASE} />
    </>
  );
}
