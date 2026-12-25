import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { toShown } from "@/lib/ideaData";
import { KIND_LABEL, ideaMatches, numbered } from "@/lib/ideas";
import { DEFAULT_WORD, DEFAULT_WORK } from "@/lib/platform";
import { dayLabel } from "@/lib/time";
import { Icon } from "@/components/Icons";
import { IdeaNo, IdeaThumb } from "@/components/IdeaThumb";
import { AddMenu } from "./AddMenu";

const SAVED: Record<string, string> = {
  public: "入れました。相談者の「考え方」のページで見られます。",
  replaced: "直したものに入れかえました。",
  draft: "下書きに保存しました。先生だけに見えています。",
  hidden: "下書きに戻しました。相談者には見えません。",
  deleted: "削除しました。",
  order: "読む順番を変えました。",
  today: "今日のことばとワークを変えました。",
};

/** スマホでは見出しの下、パソコンでは右上に出す */
function LookLink({ className }: { className: string }) {
  return (
    <Link href={LOOK_BASE} className={className}>
      <Icon name="eye" />
      相談者の画面を見る
    </Link>
  );
}

export default async function SupporterIdeas({ searchParams }: PageProps<"/s/ideas">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const [salon, rows] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.idea.findMany({
      where: { salonId: me.salonId },
      include: { category: true, _count: { select: { views: true } } },
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  const ideas = await toShown(rows);
  const live = numbered(ideas.filter((i) => i.publishedAt));
  const drafts = ideas.filter((i) => !i.publishedAt).map((i) => ({ ...i, no: 0 }));
  const draftTab = sp.tab === "draft";
  const inTab = draftTab ? drafts : live;
  const categories = [...new Map(inTab.flatMap((i) => (i.category ? [[i.category.id, i.category] as const] : []))).values()].sort((a, b) => a.order - b.order);
  const cat = categories.find((c) => c.id === sp.cat)?.id ?? "";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const shown = inTab.filter((i) => (!cat || i.categoryId === cat) && ideaMatches(i, q));
  const message = typeof sp.saved === "string" ? SAVED[sp.saved] : undefined;
  const href = (q: Record<string, string>) => `/s/ideas?${new URLSearchParams(Object.entries(q).filter(([, v]) => v))}`;

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold md:text-3xl">先生の考え方</h1>
          <div className="flex gap-2">
            <LookLink className="btn-secondary hidden h-11 md:inline-flex" />
            <AddMenu className="btn-primary h-11" />
          </div>
        </div>
        <p className="phrase text-sm text-gray-600">相談者がいつでも見られる、先生の資料</p>
        <LookLink className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-brand-700 md:hidden" />
      </header>

      {message && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          {message}
        </p>
      )}

      {ideas.length > 0 && (
        <form action="/s/ideas" role="search" className="flex gap-2 md:max-w-md">
          {draftTab && <input type="hidden" name="tab" value="draft" />}
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-xl bg-gray-100 px-3.5 text-gray-600 focus-within:ring-2 focus-within:ring-brand-600">
            <Icon name="search" />
            <input key={q} type="search" name="q" defaultValue={q} maxLength={60} aria-label="資料をさがす" placeholder="タイトルや言葉でさがす" className="min-w-0 flex-1 bg-transparent text-base text-gray-900 focus:outline-none" />
          </label>
          <button className="btn-soft h-12">さがす</button>
        </form>
      )}

      <section>
        <nav aria-label="見せているものと下書き" className="flex items-end gap-6 border-b border-gray-200 text-[17px] font-bold">
          {[
            { on: !draftTab, href: href({ q }), label: `見せている ${live.length}` },
            { on: draftTab, href: href({ tab: "draft", q }), label: `下書き ${drafts.length}` },
          ].map((t) => (
            <Link key={t.href} href={t.href} scroll={false} aria-current={t.on ? "page" : undefined} className={`-mb-px border-b-3 pb-2.5 pt-2 ${t.on ? "border-fill" : "border-transparent text-gray-500"}`}>
              {t.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="カテゴリーでしぼりこむ" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-3 text-sm font-bold [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {(categories.length ? [{ id: "", name: "すべて" }, ...categories] : []).map((c) => (
            <Link
              key={c.id}
              href={href({ tab: draftTab ? "draft" : "", cat: c.id, q })}
              scroll={false}
              aria-current={c.id === cat ? "true" : undefined}
              className={`whitespace-nowrap rounded-full px-4 py-2.5 ${c.id === cat ? "bg-fill text-on-fill" : "bg-brand-100 text-brand-800"}`}
            >
              {c.name}
            </Link>
          ))}
          <Link href="/s/ideas/categories" className="whitespace-nowrap rounded-full border border-dashed border-gray-400 px-4 py-2.5 text-gray-700">
            カテゴリーを整える
          </Link>
        </nav>
        {q && (
          <p role="status" className="flex flex-wrap items-center gap-x-3 pb-1 text-sm text-gray-700">
            <span className="break-all">
              「{q}」で、{shown.length ? `${shown.length}つ見つかりました` : "見つかりませんでした"}
            </span>
            <Link href={href({ tab: draftTab ? "draft" : "" })} className="inline-flex min-h-11 items-center font-bold text-brand-700">
              さがすのをやめる
            </Link>
          </p>
        )}
        {!q && !draftTab && live.length > 1 && (
          <div className="flex min-h-11 items-center justify-between gap-3 text-sm">
            <span className="phrase text-gray-600">相談者には、No.1から順に出ます</span>
            <Link href="/s/ideas/order" className="inline-flex min-h-11 shrink-0 items-center font-bold text-brand-700">
              読む順番を変える
            </Link>
          </div>
        )}
        {!q && shown.length === 0 && (
          <p className="phrase py-6 text-sm leading-relaxed text-gray-600">
            {draftTab ? "下書きはありません。" : "まだ何も入っていません。右上の「入れる」から、動画・PDF・文章を入れられます。短い文章ひとつからで大丈夫です。"}
          </p>
        )}
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 pt-2 sm:grid-cols-3 md:gap-x-5 md:gap-y-8 xl:grid-cols-4">
          {shown.map((i) => (
            <li key={i.id} className="min-w-0">
              <Link href={i.publishedAt ? `/s/ideas/${i.id}` : `/s/ideas/${i.id}/edit`} className="group block">
                <IdeaThumb idea={i} className="w-full transition group-hover:opacity-90" />
                {i.no > 0 && <IdeaNo no={i.no} className="mt-2.5 block text-[19px]" />}
                <span className={`phrase line-clamp-3 break-words text-[15px] font-bold leading-snug ${i.no > 0 ? "mt-1" : "mt-2.5"}`}>{i.title || "タイトルがまだありません"}</span>
                <span className="mt-1 block break-words text-xs leading-relaxed text-gray-600">
                  {[KIND_LABEL[i.kind], i.category?.name].filter(Boolean).join("・")}・
                  <span className="whitespace-nowrap">{i.publishedAt ? `${i._count.views}人が見た` : `${dayLabel(i.updatedAt)}に保存`}</span>
                </span>
                {i.publishedAt && i.pending !== null && <span className="mt-1 block text-xs font-bold text-brand-700">直しかけがあります</span>}
                {!i.publishedAt && <span className="mt-1 block text-xs font-bold text-brand-700">続きを書く</span>}
              </Link>
            </li>
          ))}
        </ul>
        {draftTab && drafts.length > 0 && <p className="pt-6 text-center text-xs text-gray-600">下書きは、先生だけに見えています。</p>}
      </section>

      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="font-bold">今日のひとこと</h2>
          <span className="text-xs text-gray-600">相談者のホームに出ます</span>
        </div>
        <Link href="/s/ideas/today" className="mt-2 block divide-y divide-gray-100 rounded-xl border border-gray-200 px-4 hover:bg-gray-50">
          {[
            ["今日のことば", salon.dailyWord || DEFAULT_WORD],
            ["今日のワーク", salon.dailyWork || DEFAULT_WORK],
          ].map(([label, text], n) => (
            <span key={label} className="flex items-center gap-3 py-3.5">
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-gray-600">{label}</span>
                <span className="phrase mt-0.5 line-clamp-2 break-words text-[15px] font-bold leading-snug">{text}</span>
              </span>
              {n === 0 && <span className="text-sm font-bold text-brand-700">変える</span>}
            </span>
          ))}
        </Link>
      </section>
    </div>
  );
}
