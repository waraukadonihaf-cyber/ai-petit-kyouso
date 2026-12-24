import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { beliefUsage, topicsToWrite } from "@/lib/ideaHintData";
import { ABOUT_ME, seasonTopics } from "@/lib/ideaHints";
import { jstDay } from "@/lib/platform";
import { BackHead } from "@/components/BackHead";
import { Row, RowList } from "@/components/RowList";

type Hint = { topic: string; note?: string; belief?: string };

export default async function HintsPage() {
  const me = await requireSalonUser("SUPPORTER");
  const [topics, usage, beliefs, popular, clients] = await Promise.all([
    topicsToWrite(me.salonId),
    beliefUsage(me.salonId),
    prisma.belief.findMany({ where: { salonId: me.salonId, active: true, ideas: { none: {} } }, orderBy: { createdAt: "asc" } }),
    prisma.idea.findFirst({
      where: { salonId: me.salonId, publishedAt: { not: null }, views: { some: {} } },
      orderBy: { views: { _count: "desc" } },
      include: { _count: { select: { views: true } } },
    }),
    prisma.user.count({ where: { salonId: me.salonId, role: "CLIENT" } }),
  ]);
  const seen = popular?._count.views ?? 0;
  const groups: { heading: string; hints: Hint[] }[] = [
    { heading: "相談から（この30日）", hints: topics.slice(0, 5).map((t) => ({ topic: t.topic, note: `${t.count}件の相談がありました` })) },
    {
      heading: "先生がよく伝えていること",
      hints: beliefs
        .map((b) => ({ topic: b.title, belief: b.id, used: usage.get(b.title) ?? 0 }))
        .sort((a, b) => b.used - a.used)
        .slice(0, 5)
        .map(({ used, ...h }) => ({ ...h, note: used ? `返事で${used}回使った考え方。まだ文章がありません` : "分身に教えた考え方。まだ文章がありません" })),
    },
    { heading: "いまの季節", hints: seasonTopics(Number(jstDay(new Date()).slice(5, 7))).map((topic) => ({ topic })) },
    { heading: "先生のことを話す", hints: ABOUT_ME.map((topic) => ({ topic })) },
    {
      heading: "よく読まれたものの続き",
      hints: popular ? [{ topic: `「${popular.title}」の続き`, note: seen >= clients && clients > 1 ? `${clients}人全員が見ました` : `${seen}人が見ました` }] : [],
    },
  ];

  return (
    <div className="max-w-xl space-y-6">
      <BackHead href="/s/ideas" title="書くヒント" />
      {groups
        .filter((g) => g.hints.length > 0)
        .map((g) => (
          <section key={g.heading}>
            <h2 className="mb-2 font-bold">{g.heading}</h2>
            <RowList>
              {g.hints.map((h) => (
                <Row
                  key={h.topic}
                  href={`/s/ideas/hints/way?${new URLSearchParams({ topic: h.topic, ...(h.belief ? { belief: h.belief } : {}) })}`}
                  title={h.topic}
                  note={h.note}
                  end={<span className="text-sm font-bold text-brand-700">書く</span>}
                />
              ))}
            </RowList>
          </section>
        ))}
      <p className="text-center text-sm">
        <Link href="/s/ideas/new" className="inline-flex min-h-11 items-center font-bold text-brand-700">
          ヒントを使わずに、自由に書く
        </Link>
      </p>
    </div>
  );
}
