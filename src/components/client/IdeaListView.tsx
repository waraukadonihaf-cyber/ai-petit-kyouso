import Link from "next/link";
import { KIND_LABEL, isNew, kindNote, type IdeaKind, type ShownIdea } from "@/lib/ideas";
import { Icon } from "@/components/Icons";
import { VideoThumb } from "@/components/VideoThumb";

type Listed = ShownIdea & { publishedAt: Date | null; category: { id: string; name: string; order: number } | null };

const KIND_FILTER: Record<IdeaKind, string> = { VIDEO: "動画を見る", TEXT: "文章を読む", FILE: "資料を開く" };

/** 相談者の「考え方」の一覧。種類とカテゴリーは、2つ以上あるときだけ選べる */
export function IdeaListView({
  base,
  by,
  all,
  sp,
}: {
  base: string;
  by: string;
  all: Listed[];
  sp: Record<string, string | string[] | undefined>;
}) {
  const kinds = (Object.keys(KIND_LABEL) as IdeaKind[]).filter((k) => all.some((i) => i.kind === k));
  const categories = [...new Map(all.flatMap((i) => (i.category ? [[i.category.id, i.category] as const] : []))).values()].sort((a, b) => a.order - b.order);
  const kind = kinds.find((k) => k === sp.kind) ?? "";
  const cat = categories.find((c) => c.id === sp.cat)?.id ?? "";
  const ideas = all.filter((i) => (!kind || i.kind === kind) && (!cat || i.category?.id === cat));
  const href = (next: { kind: string; cat: string }) => {
    const q = new URLSearchParams(Object.entries(next).filter(([, v]) => v)).toString();
    return `${base}/ideas${q ? `?${q}` : ""}`;
  };

  return (
    <div className="space-y-3">
      <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-[25rem] [mask-image:linear-gradient(#000_60%,transparent)]" />
      <p className="pt-2 text-[13px] font-medium">{by}の考え方</p>
      <h1 className="headline pb-3 text-[2.1rem] leading-[1.32]">
        迷ったとき、
        <br />
        先生ならこう考える。
      </h1>
      {categories.length > 0 && (
        <Filter
          label="カテゴリー"
          items={[{ id: "", name: "すべて" }, ...categories].map((c) => ({ key: c.id, label: c.name, href: href({ kind, cat: c.id }), on: c.id === cat }))}
        />
      )}
      {kinds.length > 1 && (
        <Filter
          label="種類"
          small={categories.length > 0}
          items={[
            { key: "", label: categories.length > 0 ? "動画も文章も" : "すべて", href: href({ kind: "", cat }), on: !kind },
            ...kinds.map((k) => ({ key: k, label: KIND_FILTER[k], href: href({ kind: k, cat }), on: k === kind })),
          ]}
        />
      )}
      {ideas.length === 0 && (
        <p className="phrase rounded-card bg-white p-6 text-sm leading-relaxed">
          まだありません。{all.length === 0 && `${by}が動画や文章を載せると、ここで見られます。`}
        </p>
      )}
      <ul className="space-y-3">
        {ideas.map((idea, i) => {
          const video = idea.kind === "VIDEO";
          const big = video && i === 0;
          return (
            <li key={idea.id}>
              <Link href={`${base}/ideas/${idea.id}`} className={`rounded-card bg-white shadow-xs ${big ? "block p-3" : "flex items-center gap-4 p-3"}`}>
                {video && (
                  <VideoThumb
                    videoId={idea.videoId}
                    small={!big}
                    className={big ? "aspect-video w-full rounded-[1.25rem]" : "aspect-video w-32 rounded-2xl"}
                  />
                )}
                <div className={big ? "px-3 pb-2 pt-3" : video ? "min-w-0 flex-1" : "min-w-0 flex-1 px-3 py-2"}>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-600">
                    {kindNote(idea)}
                    {idea.category && `・${idea.category.name}`}
                    {idea.publishedAt && isNew(idea.publishedAt) && <span className="badge bg-brand-100 text-brand-800">新しい</span>}
                  </p>
                  <p className={`phrase headline mt-1 break-words leading-snug ${big ? "text-xl" : "text-lg"}`}>{idea.title}</p>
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

function Filter({ label, items, small = false }: { label: string; items: { key: string; label: string; href: string; on: boolean }[]; small?: boolean }) {
  return (
    <nav className={`-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] ${small ? "text-xs" : "text-sm font-medium"}`} aria-label={`${label}でしぼりこむ`}>
      {items.map((f) => (
        <Link
          key={f.key}
          href={f.href}
          scroll={false}
          aria-current={f.on ? "page" : undefined}
          className={
            small
              ? `whitespace-nowrap px-1 py-2 ${f.on ? "font-medium underline underline-offset-4" : "text-gray-700"} mr-2`
              : `whitespace-nowrap rounded-full px-4 py-2 ${f.on ? "bg-fill text-on-fill" : "bg-white/80"}`
          }
        >
          {f.label}
        </Link>
      ))}
    </nav>
  );
}
