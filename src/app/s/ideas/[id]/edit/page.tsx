import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { toShown } from "@/lib/ideaData";
import { numbered, readPending, youtubeLink } from "@/lib/ideas";
import { BeliefMemo } from "../../BeliefMemo";
import { IdeaEditor } from "../../IdeaEditor";
import { editorData } from "../../editorData";

export default async function EditIdea({ params }: PageProps<"/s/ideas/[id]/edit">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const [data, idea] = await Promise.all([editorData(me.salonId), prisma.idea.findFirst({ where: { id, salonId: me.salonId }, include: { belief: true } })]);
  if (!idea) notFound();
  const pending = idea.publishedAt ? readPending(idea.pending) : null;
  const live = idea.publishedAt ? await prisma.idea.findMany({ where: { salonId: me.salonId, publishedAt: { not: null } }, select: { id: true, order: true } }) : [];
  const no = numbered(live).find((i) => i.id === id)?.no ?? data.nextNo;
  const [shown] = await toShown([{ ...idea, ...pending }]);
  return (
    <IdeaEditor
      {...data}
      nextNo={no}
      live={idea.publishedAt !== null}
      way={null}
      memo={idea.belief && <BeliefMemo belief={idea.belief} />}
      initial={{
        id: idea.id,
        kind: shown.kind,
        title: shown.title,
        link: shown.videoId ? youtubeLink(shown.videoId) : "",
        point: shown.point,
        body: shown.body,
        categoryId: data.categories.some((c) => c.id === shown.categoryId) ? shown.categoryId : null,
        files: shown.files,
        thumbStyle: shown.thumbStyle,
        thumbWords: shown.thumbWords,
        thumbFileId: shown.thumbFileId,
        topic: idea.topic,
        beliefId: idea.beliefId ?? "",
      }}
    />
  );
}
