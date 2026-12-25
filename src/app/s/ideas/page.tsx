import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { topicsToWrite } from "@/lib/ideaHintData";
import { ABOUT_ME, seasonTopics } from "@/lib/ideaHints";
import { toShown } from "@/lib/ideaData";
import { KIND_LABEL, numbered } from "@/lib/ideas";
import { DEFAULT_WORD, DEFAULT_WORK, jstDay } from "@/lib/platform";
import { dayLabel, daysAgo } from "@/lib/time";
import { Icon } from "@/components/Icons";
import { IdeaThumb } from "@/components/IdeaThumb";
import { AddMenu } from "./AddMenu";

const SAVED: Record<string, string> = {
  public: "載せました。相談者の「考え方」のページで見られます。",
  replaced: "直したものに入れかえました。",
  draft: "下書きに保存しました。先生だけに見えています。",
  hidden: "下書きに戻しました。相談者には見えません。",
  deleted: "削除しました。",
  order: "読む順番を変えました。",
  today: "今日のことばとワークを変えました。",
};

export default async function SupporterIdeas({ searchParams }: PageProps<"/s/ideas">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const [salon, rows, reached, topics] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.idea.findMany({
      where: { salonId: me.salonId },
      include: { category: true, _count: { select: { views: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.ideaView.count({ where: { lastAt: { gte: daysAgo(30) }, idea: { salonId: me.salonId } } }),
    topicsToWrite(me.salonId),
  ]);
  const ideas = await toShown(rows);
  const live = numbered(ideas.filter((i) => i.publishedAt));
  const drafts = ideas.filter((i) => !i.publishedAt).map((i) => ({ ...i, no: 0 }));
  const draftTab = sp.tab === "draft";
  const inTab = draftTab ? drafts : live;
  const categories = [...new Map(inTab.flatMap((i) => (i.category ? [[i.category.id, i.category] as const] : []))).values()].sort((a, b) => a.order - b.order);
  const cat = categories.find((c) => c.id === sp.cat)?.id ?? "";
  const shown = inTab.filter((i) => !cat || i.categoryId === cat);
  const message = typeof sp.saved === "string" ? SAVED[sp.saved] : undefined;
  const month = Number(jstDay(new Date()).slice(5, 7));
  const next = topics[0] ? { topic: topics[0].topic, label: `次に書くなら（${topics[0].count}件の相談）` } : { topic: seasonTopics(month)[0] ?? ABOUT_ME[0], label: "次に書くなら（いまの季節）" };
  const href = (q: Record<string, string>) => `/s/ideas?${new URLSearchParams(Object.entries(q).filter(([, v]) => v))}`;

  return (
    <div className="space-y-5">
      <section className="-mx-4 -mt-4 bg-[#0c1626] px-5 pb-5 pt-5 text-white md:mx-0 md:mt-0 md:rounded-2xl md:px-8 md:py-7">
        <div className="flex items-center justify-between">
          <h1 className="font-bold">先生の考え方</h1>
          <AddMenu className="btn h-11 rounded-md bg-[#4aa3ff] text-[#0c1626] hover:bg-[#74b9ff]" />
        </div>
        {live.length === 0 ? (
          <>
            <p className="mt-9 text-sm font-bold">相談者に見える、動画・文章・資料</p>
            <p className="phrase mt-2 text-[2rem] font-bold leading-snug">返事を待つ時間も、先生の言葉が届きます。</p>
          </>
        ) : (
          <>
            <p className="mt-9 text-sm font-bold">この30日で、先生の言葉が届いた人</p>
            <p className="mt-1 text-[5.5rem] font-bold leading-none tracking-tighter tabular-nums">
              {reached}
              <span className="ml-2 text-xl tracking-normal">人（のべ）</span>
            </p>
          </>
        )}
        <Link href={LOOK_BASE} className="btn mt-7 h-12 w-full rounded-md border border-white/60 md:w-auto">
          <Icon name="eye" />
          相談者の画面を見る
        </Link>
        <div className="mt-6 border-t border-white/25 pt-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-white/75">{next.label}</p>
              <p className="phrase mt-1 break-words text-lg font-bold leading-snug">{next.topic}</p>
            </div>
            <Link href={`/s/ideas/hints/way?topic=${encodeURIComponent(next.topic)}`} className="btn h-11 rounded-md border border-white">
              書く
            </Link>
          </div>
          <Link href="/s/ideas/hints" className="mt-2 inline-flex min-h-11 items-center text-sm text-white/85 underline underline-offset-4">
            ほかのヒントを見る
          </Link>
        </div>
      </section>

      {message && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          {message}
        </p>
      )}

      <section>
        <nav aria-label="見せているものと下書き" className="flex items-end gap-6 border-b border-gray-200 text-[17px] font-bold">
          {[
            { on: !draftTab, href: "/s/ideas", label: `見せている ${live.length}` },
            { on: draftTab, href: "/s/ideas?tab=draft", label: `下書き ${drafts.length}` },
          ].map((t) => (
            <Link key={t.href} href={t.href} scroll={false} aria-current={t.on ? "page" : undefined} className={`-mb-px border-b-3 pb-2.5 pt-2 ${t.on ? "border-fill" : "border-transparent text-gray-500"}`}>
              {t.label}
            </Link>
          ))}
          {!draftTab && live.length > 0 && <span className="ml-auto pb-3 text-xs font-normal text-gray-600">見た人</span>}
        </nav>
        <nav aria-label="カテゴリーでしぼりこむ" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-3 text-sm font-bold [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {(categories.length ? [{ id: "", name: "すべて" }, ...categories] : []).map((c) => (
            <Link
              key={c.id}
              href={href({ tab: draftTab ? "draft" : "", cat: c.id })}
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
          {live.length > 1 && (
            <Link href="/s/ideas/order" className="whitespace-nowrap rounded-full border border-dashed border-gray-400 px-4 py-2.5 text-gray-700">
              読む順番を変える
            </Link>
          )}
        </nav>
        {shown.length === 0 && (
          <p className="py-6 text-sm leading-relaxed text-gray-600">{draftTab ? "下書きはありません。" : "まだありません。短い文章ひとつからで大丈夫です。"}</p>
        )}
        <ul className="divide-y divide-gray-200 border-b border-gray-200">
          {shown.map((i) => (
            <li key={i.id}>
              <Link href={i.publishedAt ? `/s/ideas/${i.id}` : `/s/ideas/${i.id}/edit`} className="flex min-h-22 items-center gap-3.5 py-3 hover:bg-gray-50">
                <IdeaThumb idea={i} className="w-20" />
                <span className="min-w-0 flex-1">
                  <span className="phrase line-clamp-2 break-words text-[17px] font-bold leading-snug">{i.title || "タイトルがまだありません"}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-gray-600">
                    {[
                      i.no > 0 && `No.${i.no}`,
                      KIND_LABEL[i.kind],
                      i.publishedAt ? dayLabel(i.publishedAt) : `${dayLabel(i.updatedAt)}に保存`,
                      i.category?.name,
                      i.publishedAt && i.pending && "直しかけ",
                    ]
                      .filter(Boolean)
                      .join("・")}
                  </span>
                </span>
                {i.publishedAt ? (
                  <span className="shrink-0 text-2xl font-bold tabular-nums">
                    {i._count.views}
                    <span className="ml-0.5 text-xs font-normal text-gray-600">人</span>
                  </span>
                ) : (
                  <span className="shrink-0 text-sm font-bold text-brand-700">続きを書く</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
        {draftTab && drafts.length > 0 && <p className="pt-3 text-center text-xs text-gray-600">下書きは、先生だけに見えています。</p>}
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
