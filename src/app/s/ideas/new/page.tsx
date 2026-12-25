import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { wayOf } from "@/lib/ideaHints";
import { BeliefMemo } from "../BeliefMemo";
import { IdeaEditor } from "../IdeaEditor";
import { editorData } from "../editorData";

export default async function NewIdea({ searchParams }: PageProps<"/s/ideas/new">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const kind = sp.kind === "video" ? "VIDEO" : sp.kind === "file" ? "FILE" : "TEXT";
  const [data, belief] = await Promise.all([
    editorData(me.salonId),
    typeof sp.belief === "string" ? prisma.belief.findFirst({ where: { id: sp.belief, salonId: me.salonId } }) : null,
  ]);
  const topic = typeof sp.topic === "string" ? sp.topic.slice(0, 100) : "";
  return (
    <IdeaEditor
      {...data}
      live={false}
      way={kind === "TEXT" ? wayOf(sp.way) : null}
      voiceFirst={sp.voice === "1"}
      memo={belief && <BeliefMemo belief={belief} />}
      initial={{ id: "", kind, title: belief?.title ?? "", link: "", point: "", body: "", categoryId: null, files: [], thumbStyle: "", thumbWords: "", thumbFileId: "", topic, beliefId: belief?.id ?? "" }}
    />
  );
}
