import { notFound } from "next/navigation";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { publishedIdea } from "@/lib/ideaData";
import { IdeaView } from "@/components/client/IdeaView";
import { MarkViewed } from "./MarkViewed";

export default async function ClientIdea({ params }: PageProps<"/c/ideas/[id]">) {
  const me = await requireSalonUser("CLIENT");
  const { id } = await params;
  const found = await publishedIdea(me.salonId, id);
  if (!found) notFound();
  return (
    <>
      <MarkViewed ideaId={found.idea.id} />
      <IdeaView idea={found.idea} no={found.idea.no} next={found.next} by={found.by} base={CLIENT_BASE} />
    </>
  );
}
