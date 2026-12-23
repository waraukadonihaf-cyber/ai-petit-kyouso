import Link from "next/link";
import { prisma } from "@/lib/db";
import { pickForToday, readMinutes } from "@/lib/ideas";
import { jstDay } from "@/lib/platform";
import { VideoThumb } from "./VideoThumb";

/** 相談者のホームに出す、先生の考え方1つ。まだ何も載っていなければ出さない */
export async function IdeaCard({ salon, waiting }: { salon: { id: string; supporterName: string }; waiting: boolean }) {
  const ideas = await prisma.idea.findMany({
    where: { salonId: salon.id, publishedAt: { not: null } },
    orderBy: { publishedAt: "desc" },
  });
  const idea = pickForToday(ideas, jstDay(new Date()));
  if (!idea) return null;
  const video = idea.kind === "VIDEO";
  return (
    <section className="card p-3">
      <div className="flex items-center justify-between gap-3 px-3 pb-3 pt-2">
        <h2 className="headline text-xl">{waiting ? "返事を待つ間に" : `${salon.supporterName}の考え方`}</h2>
        <Link href="/c/ideas" className="shrink-0 text-xs text-brand-700 underline">
          すべて見る →
        </Link>
      </div>
      <Link href={`/c/ideas/${idea.id}`} className="block">
        {video && <VideoThumb videoId={idea.videoId} className="aspect-video w-full rounded-[1.25rem]" />}
        <div className={video ? "px-3 pb-2 pt-3" : "bg-mesh-cool rounded-[1.25rem] p-6"}>
          <p className="text-xs text-gray-600">
            {salon.supporterName}の{video ? "動画" : `文章・${readMinutes(idea.body)}分で読める`}
          </p>
          <p className={`phrase headline mt-1 leading-snug ${video ? "text-lg" : "text-2xl"}`}>{idea.title}</p>
        </div>
      </Link>
    </section>
  );
}
