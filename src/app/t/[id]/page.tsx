import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { DEFAULT_WORD, EVENT_KINDS, fmtEventDate } from "@/lib/platform";

export default async function SalonIntro({ params }: PageProps<"/t/[id]">) {
  const { id } = await params;
  const salon = await prisma.salon.findUnique({
    where: { id },
    include: {
      _count: { select: { users: { where: { role: "CLIENT" } } } },
      events: {
        where: { cancelledAt: null, startsAt: { gt: new Date() }, kind: "ROUNDTABLE" },
        orderBy: { startsAt: "asc" },
        take: 3,
      },
    },
  });
  // 「載せない」にしているサロンは、紹介ページも出さない（運営・先生が確認する場合は先生の画面から）
  if (!salon || !salon.isPublic) notFound();

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-stone-200 bg-white px-4 py-3">
        <Link href="/" className="font-bold">
          AIプチ教祖（仮）
        </Link>
      </header>
      <main className="mx-auto w-full max-w-2xl space-y-5 p-4 py-8">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-teal-100 text-2xl font-bold text-teal-800">
            {salon.supporterName.slice(0, 1)}
          </span>
          <div>
            <p className="text-xs text-stone-500">{salon.category || "カテゴリー未設定"}</p>
            <h1 className="text-2xl font-bold">{salon.supporterName}</h1>
            <p className="text-sm text-stone-600">{salon.name}・参加者 {salon._count.users}人</p>
          </div>
        </div>
        {salon.catchphrase && <p className="text-lg font-medium leading-relaxed">{salon.catchphrase}</p>}
        {salon.intro && <p className="card whitespace-pre-wrap text-sm leading-relaxed">{salon.intro}</p>}

        <section className="card space-y-1 bg-gradient-to-br from-teal-50 to-white">
          <p className="text-xs text-stone-500">今日のことば</p>
          <p className="text-lg font-medium">{salon.dailyWord || DEFAULT_WORD}</p>
        </section>

        <section className="card space-y-2">
          <h2 className="font-bold">このサロンでできること</h2>
          <ul className="list-inside list-disc space-y-1 text-sm text-stone-700">
            <li>毎日のことばと、3分でできるワーク</li>
            <li>いつでも相談できる窓口（{salon.supporterName}が確認してから返信が届きます）</li>
            <li>自分の変化が残る記録帳</li>
            <li>座談会や個別セッションで、{salon.supporterName}に会える</li>
          </ul>
        </section>

        {salon.events.length > 0 && (
          <section className="card space-y-2">
            <h2 className="font-bold">これからの予定</h2>
            <ul className="space-y-1 text-sm">
              {salon.events.map((e) => (
                <li key={e.id}>
                  {fmtEventDate(e.startsAt)}　{e.title}
                  <span className="ml-1 text-xs text-stone-500">（{EVENT_KINDS[e.kind]}）</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm leading-relaxed text-teal-950">
          <p className="font-bold">参加するには</p>
          <p>いまはテスト中のため招待制です。{salon.supporterName}から届いた招待リンクを開くと参加できます。</p>
        </section>
      </main>
    </div>
  );
}
