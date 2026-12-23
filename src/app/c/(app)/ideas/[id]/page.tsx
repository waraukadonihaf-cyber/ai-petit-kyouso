import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { readMinutes, youtubeEmbed } from "@/lib/ideas";
import { Icon } from "@/components/Icons";
import { TalkLink } from "@/components/TalkLink";

export default async function ClientIdea({ params }: PageProps<"/c/ideas/[id]">) {
  const me = await requireSalonUser("CLIENT");
  const { id } = await params;
  const idea = await prisma.idea.findFirst({
    where: { id, salonId: me.salonId, publishedAt: { not: null } },
    include: { salon: { select: { supporterName: true } } },
  });
  if (!idea) notFound();
  const video = idea.kind === "VIDEO";
  const by = idea.salon.supporterName;

  return (
    <article>
      {!video && (
        <div aria-hidden className="bg-mesh-cool absolute inset-x-0 top-0 -z-10 h-72 [mask-image:linear-gradient(#000_50%,transparent)]" />
      )}
      <Link href="/c/ideas" className="inline-flex items-center gap-2 pb-4 text-sm font-medium">
        <Icon name="back" />
        考え方の一覧
      </Link>
      {video && (
        <iframe
          src={youtubeEmbed(idea.videoId)}
          title={idea.title}
          className="-mx-5 aspect-video w-[calc(100%+2.5rem)] bg-gray-900"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      )}
      <p className="pt-6 text-xs text-gray-700">
        {by}の{video ? "動画" : `文章・${readMinutes(idea.body)}分で読める`}
      </p>
      <h1 className={`phrase headline mt-2 ${video ? "text-[1.75rem] leading-snug" : "text-[2.1rem] leading-[1.32]"}`}>{idea.title}</h1>
      {idea.body && (
        <p className={`whitespace-pre-wrap text-gray-800 ${video ? "mt-3 text-[15px] leading-loose" : "mt-8 text-base leading-[2.05]"}`}>{idea.body}</p>
      )}
      {video && idea.point && (
        <div className="bg-mesh-cool mt-5 rounded-card p-6">
          <p className="text-[13px] font-medium">この動画でいちばん伝えたいこと</p>
          <p className="phrase headline mt-2 whitespace-pre-wrap text-xl leading-relaxed">{idea.point}</p>
        </div>
      )}
      <TalkLink href={`/c/chat?about=${idea.id}`} label={video ? "見て思ったことを話す" : "読んで思ったことを話す"} className="mt-7" />
    </article>
  );
}
