import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { isNew, readMinutes } from "@/lib/ideas";
import { Icon } from "@/components/Icons";
import { VideoThumb } from "@/components/VideoThumb";

const FILTERS = [
  { kind: "", label: "すべて" },
  { kind: "VIDEO", label: "動画を見る" },
  { kind: "TEXT", label: "文章を読む" },
];

export default async function ClientIdeas({ searchParams }: PageProps<"/c/ideas">) {
  const me = await requireSalonUser("CLIENT");
  const { kind } = await searchParams;
  const filter = FILTERS.find((f) => f.kind === kind)?.kind ?? "";
  const [salon, all] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.idea.findMany({ where: { salonId: me.salonId, publishedAt: { not: null } }, orderBy: { publishedAt: "desc" } }),
  ]);
  const ideas = all.filter((i) => !filter || i.kind === filter);
  const mixed = new Set(all.map((i) => i.kind)).size > 1;

  return (
    <div className="space-y-3">
      <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-[25rem] [mask-image:linear-gradient(#000_60%,transparent)]" />
      <p className="pt-2 text-[13px] font-medium">{salon.supporterName}の考え方</p>
      <h1 className="headline pb-3 text-[2.1rem] leading-[1.32]">
        迷ったとき、
        <br />
        先生ならこう考える。
      </h1>
      {mixed && (
        <nav className="flex gap-2 text-sm font-medium" aria-label="しぼりこみ">
          {FILTERS.map((f) => (
            <Link
              key={f.kind}
              href={f.kind ? `/c/ideas?kind=${f.kind}` : "/c/ideas"}
              aria-current={f.kind === filter ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-4 py-2 ${f.kind === filter ? "bg-fill text-on-fill" : "bg-white/80"}`}
            >
              {f.label}
            </Link>
          ))}
        </nav>
      )}
      {ideas.length === 0 && (
        <p className="phrase rounded-card bg-white p-6 text-sm leading-relaxed">
          まだありません。{salon.supporterName}が動画や文章を載せると、ここで見られます。
        </p>
      )}
      <ul className="space-y-3">
        {ideas.map((idea, i) => {
          const video = idea.kind === "VIDEO";
          const big = video && i === 0;
          const fresh = isNew(idea.publishedAt!);
          return (
            <li key={idea.id}>
              <Link href={`/c/ideas/${idea.id}`} className={`rounded-card bg-white shadow-xs ${big ? "block p-3" : "flex items-center gap-4 p-3"}`}>
                {video && (
                  <VideoThumb
                    videoId={idea.videoId}
                    small={!big}
                    className={big ? "aspect-video w-full rounded-[1.25rem]" : "aspect-video w-32 rounded-2xl"}
                  />
                )}
                <div className={big ? "px-3 pb-2 pt-3" : video ? "min-w-0 flex-1" : "min-w-0 flex-1 px-3 py-2"}>
                  <p className="flex items-center gap-2 text-xs text-gray-600">
                    {video ? "動画" : `文章・${readMinutes(idea.body)}分で読める`}
                    {fresh && <span className="badge bg-brand-100 text-brand-800">新しい</span>}
                  </p>
                  <p className={`phrase headline mt-1 leading-snug ${big ? "text-xl" : "text-lg"}`}>{idea.title}</p>
                </div>
                {!video && <Icon name="next" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
