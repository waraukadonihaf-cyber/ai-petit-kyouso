import Link from "next/link";
import type { ComponentProps } from "react";
import type { PublishedIdea } from "@/lib/ideaData";
import { isNew } from "@/lib/ideas";
import { Icon } from "@/components/Icons";
import { IdeaNo, IdeaThumb } from "@/components/IdeaThumb";
import { IdeaRow } from "./IdeaRow";

/** 行き先がなければ、押せない形で同じ見た目を出す */
function MaybeLink({ href, scroll, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href?: string }) {
  return href ? <Link href={href} scroll={scroll} {...rest} /> : <span className={rest.className}>{rest.children}</span>;
}

/** 相談者の「教材」の一覧。先生が決めた順番に並べ、まだ見ていないものから続けられる。base がなければ、先生の確認用（押せない） */
export function IdeaListView({
  base,
  by,
  all,
  seen,
  sp,
}: {
  base?: string;
  by: string;
  all: PublishedIdea[];
  /** この相談者が、もう見たもの */
  seen: Set<string>;
  sp: Record<string, string | string[] | undefined>;
}) {
  const categories = [...new Map(all.flatMap((i) => (i.category ? [[i.category.id, i.category] as const] : []))).values()].sort((a, b) => a.order - b.order);
  const cat = categories.find((c) => c.id === sp.cat);
  const ideas = cat ? all.filter((i) => i.category?.id === cat.id) : all;
  const next = all.find((i) => !seen.has(i.id));
  const seenCount = all.filter((i) => seen.has(i.id)).length;

  return (
    <div className="space-y-3">
      <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-[25rem] [mask-image:linear-gradient(#000_60%,transparent)]" />
      <p className="pt-2 text-[13px] font-medium">{by}の教材</p>
      <h1 className="headline pb-3 text-[2.1rem] leading-[1.32]">
        迷ったとき、
        <br />
        先生ならこう考える。
      </h1>
      {!cat && next && all.length > 1 && (
        <section className="rounded-card bg-white p-3 shadow-xs">
          <div className="flex items-baseline justify-between gap-3 px-2 pt-1">
            <h2 className="headline text-lg">{seenCount ? "つづきから" : "まずは、ここから"}</h2>
            <p className="text-xs text-gray-600">
              {all.length}つのうち {seenCount}つ見ました
            </p>
          </div>
          <div aria-hidden className="mx-2 mb-4 mt-3 h-1 overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-fill" style={{ width: `${(seenCount / all.length) * 100}%` }} />
          </div>
          <MaybeLink href={base && `${base}/ideas/${next.id}`} className="block">
            <span className="flex items-center gap-4">
              <IdeaThumb idea={next} />
              <span className="min-w-0 flex-1">
                <IdeaNo no={next.no} className="text-xl" />
                <span className="phrase headline mt-1 block break-words text-[17px] leading-snug">{next.title}</span>
              </span>
            </span>
            <span className="btn-primary mt-3 h-12 w-full">{next.kind === "TEXT" ? "読む" : "見る"}</span>
          </MaybeLink>
        </section>
      )}
      {!cat && next && all.length > 1 && <h2 className="headline pt-3 text-xl">はじめから順番に</h2>}
      {categories.length > 0 && (
        <nav className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 text-sm font-medium [scrollbar-width:none]" aria-label="カテゴリーでしぼりこむ">
          {[undefined, ...categories].map((c) => (
            <MaybeLink
              key={c?.id ?? ""}
              href={base && `${base}/ideas${c ? `?cat=${c.id}` : ""}`}
              scroll={false}
              aria-current={c === cat ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-4 py-2 ${c === cat ? "bg-fill text-on-fill" : "bg-white/80"}`}
            >
              {c?.name ?? "すべて"}
            </MaybeLink>
          ))}
        </nav>
      )}
      {all.length === 0 && (
        <p className="phrase rounded-card bg-white p-6 text-sm leading-relaxed">まだ動画や文章はありません。</p>
      )}
      <ul className="space-y-3">
        {ideas.map((idea) => (
          <li key={idea.id}>
            <MaybeLink href={base && `${base}/ideas/${idea.id}`} className="block">
              <IdeaRow idea={idea} no={idea.no}>
                {seen.has(idea.id) ? (
                  <span className="flex items-center gap-0.5">
                    <Icon name="check" className="h-3.5 w-3.5" />
                    見ました
                  </span>
                ) : (
                  idea.publishedAt && isNew(idea.publishedAt) && <span className="badge bg-brand-100 text-brand-800">新しい</span>
                )}
              </IdeaRow>
            </MaybeLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
