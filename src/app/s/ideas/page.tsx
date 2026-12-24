import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { jstDay } from "@/lib/platform";
import { Icon } from "@/components/Icons";
import { VideoThumb } from "@/components/VideoThumb";

const SAVED: Record<string, string> = {
  public: "載せました。相談者の「考え方」のページで見られます。",
  draft: "下書きに保存しました。まだ相談者には見えません。",
  deleted: "削除しました。",
};

export default async function SupporterIdeas({ searchParams }: PageProps<"/s/ideas">) {
  const me = await requireSalonUser("SUPPORTER");
  const { saved } = await searchParams;
  const [ideas, beliefs] = await Promise.all([
    prisma.idea.findMany({ where: { salonId: me.salonId }, orderBy: { createdAt: "desc" } }),
    prisma.belief.findMany({ where: { salonId: me.salonId, active: true, ideas: { none: {} } }, orderBy: { createdAt: "asc" } }),
  ]);
  const message = typeof saved === "string" ? SAVED[saved] : undefined;

  return (
    <div className="space-y-6">
      <section className="bg-sky-glow -mx-4 -mt-4 px-5 py-8 text-white md:mx-0 md:mt-0 md:rounded-2xl md:px-8">
        <h1 className="text-xs font-bold">先生の考え方（相談者に見えます）</h1>
        <p className="phrase mt-2 text-[1.6rem] font-bold leading-snug">返事を待つ時間も、先生の言葉が届きます。</p>
        <div className="mt-5 grid max-w-md grid-cols-2 gap-3">
          <Link href="/s/ideas/new?kind=video" className="btn h-13 bg-white text-[15px] text-brand-700">
            動画を載せる
          </Link>
          <Link href="/s/ideas/new" className="btn h-13 bg-white text-[15px] text-brand-700">
            文章を書く
          </Link>
        </div>
      </section>

      {message && <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">{message}</p>}

      <section className="space-y-3">
        <h2 className="font-bold">載せたもの</h2>
        {ideas.length === 0 && <p className="card text-sm text-gray-500">まだありません。短い文章ひとつからで大丈夫です。</p>}
        <ul className="grid gap-3 lg:grid-cols-2">
          {ideas.map((i) => (
            <li key={i.id}>
              <Link href={`/s/ideas/${i.id}`} className="card flex items-center gap-3 p-3 hover:bg-gray-50">
                {i.kind === "VIDEO" ? (
                  <VideoThumb videoId={i.videoId} small className="h-14 w-24 rounded-lg" />
                ) : (
                  <span className="flex h-14 w-24 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                    <Icon name="file" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="phrase block text-[15px] font-bold leading-snug">{i.title}</span>
                  <span className="mt-0.5 block text-xs text-gray-500">
                    {i.publishedAt ? jstDay(i.publishedAt).slice(5).replace("-", "/") : "まだ相談者には見えません"}
                  </span>
                </span>
                <span className={`badge ${i.publishedAt ? "bg-brand-100 text-brand-800" : "bg-gray-100 text-gray-600"}`}>{i.publishedAt ? "公開中" : "下書き"}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {beliefs.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="font-bold">登録ずみの考え方から作る</h2>
            <p className="text-xs text-gray-500">いまは分身だけが使っています。そのまま相談者に見えることはありません。</p>
          </div>
          <ul className="grid gap-3 lg:grid-cols-2">
            {beliefs.map((b) => (
              <li key={b.id} className="card flex items-center justify-between gap-3">
                <span className="phrase min-w-0 text-[15px] font-bold leading-snug">{b.title}</span>
                <Link href={`/s/ideas/new?belief=${b.id}`} className="btn-soft px-4">
                  文章にする
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
