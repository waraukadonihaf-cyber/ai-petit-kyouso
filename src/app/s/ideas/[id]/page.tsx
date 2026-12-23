import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { youtubeLink } from "@/lib/ideas";
import { Icon } from "@/components/Icons";
import { deleteIdea } from "../actions";
import { BeliefMemo } from "../BeliefMemo";
import { IdeaForm } from "../IdeaForm";

export default async function EditIdea({ params }: PageProps<"/s/ideas/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const idea = await prisma.idea.findFirst({ where: { id, salonId: me.salonId }, include: { belief: true } });
  if (!idea) notFound();
  const video = idea.kind === "VIDEO";

  return (
    <div className="max-w-xl space-y-5">
      <h1 className="flex items-center gap-2 text-xl font-bold">
        <Link href="/s/ideas" aria-label="一覧へもどる">
          <Icon name="back" />
        </Link>
        {video ? "動画を直す" : "文章を直す"}
      </h1>
      {idea.belief && <BeliefMemo belief={idea.belief} />}
      <IdeaForm
        kind={video ? "VIDEO" : "TEXT"}
        initial={{
          id: idea.id,
          link: video ? youtubeLink(idea.videoId) : "",
          title: idea.title,
          point: idea.point,
          body: idea.body,
          published: idea.publishedAt !== null,
        }}
      />
      <details className="text-sm">
        <summary className="cursor-pointer text-gray-500">削除する</summary>
        <form action={deleteIdea} className="mt-3 space-y-2">
          <input type="hidden" name="id" value={idea.id} />
          <p className="text-xs text-gray-600">元に戻せません。見せるのをやめるだけなら「下書きにする」を選んで保存してください。</p>
          <button className="btn-danger">削除する</button>
        </form>
      </details>
    </div>
  );
}
