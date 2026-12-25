import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { salonCategories } from "@/lib/beliefStore";
import { beliefFull } from "@/lib/beliefText";
import { beliefUsage, topicsToTeach } from "@/lib/ideaHintData";
import { daysAgo } from "@/lib/time";
import { serverTranscription } from "@/lib/transcribe";
import { teachableIdeas } from "@/lib/teachIdea";
import { BackHead } from "@/components/BackHead";
import { Icon, type IconName } from "@/components/Icons";
import { Row, RowList, RowMark } from "@/components/RowList";
import { BeliefBoard } from "../BeliefBoard";

export default async function BeliefListPage({ searchParams }: PageProps<"/s/beliefs/list">) {
  const me = await requireSalonUser("SUPPORTER");
  const { saved } = await searchParams;
  const [salon, beliefs, categories, usage, topics, edited, stored] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.belief.findMany({ where: { salonId: me.salonId }, orderBy: { createdAt: "asc" } }),
    salonCategories(me.salonId),
    beliefUsage(me.salonId),
    topicsToTeach(me.salonId),
    prisma.approvalLog.count({ where: { salonId: me.salonId, choice: "EDIT_SEND", originalDraft: { not: "" }, createdAt: { gte: daysAgo(30) } } }),
    teachableIdeas(me.salonId),
  ]);
  const count = beliefs.filter((b) => b.active).length;
  const asked = topics.reduce((n, t) => n + t.count, 0);
  const untaught = stored.filter((i) => !i.taught).length;
  const ways: { href: string; icon: IconName; title: string; note: string; n: string }[] = [
    ...(asked ? [{ href: "#topics", icon: "chat" as const, title: "答えられなかった相談に答える", note: topics.slice(0, 2).map((t) => `${t.topic} ${t.count}件`).join("、"), n: `${asked}件` }] : []),
    ...(edited ? [{ href: "/s/beliefs/score#fixes", icon: "check" as const, title: "直した返事を、考え方に足す", note: "この30日に、先生が直して送った返事", n: `${edited}件` }] : []),
    ...(untaught ? [{ href: "/s/beliefs/store", icon: "book" as const, title: "倉庫の資料から教える", note: "「先生の考え方」の資料や文章を使う", n: `${untaught}つ` }] : []),
  ];

  return (
    <div className="space-y-6">
      <BackHead href="/s/beliefs/inside" title={`分身が使う考え方${count ? ` ${count}` : ""}`} />
      {saved === "taught" && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          保存しました。次の相談から使います。
        </p>
      )}
      {ways.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-bold">考え方を足すヒント</h2>
          <RowList>
            {ways.map((w) => (
              <Row
                key={w.href}
                href={w.href}
                mark={<RowMark icon={w.icon} />}
                title={<span className="phrase">{w.title}</span>}
                note={w.note}
                end={
                  <span className="flex shrink-0 items-center gap-2 font-bold text-brand-700">
                    {w.n}
                    <Icon name="next" className="h-4 w-4 text-gray-400" />
                  </span>
                }
              />
            ))}
          </RowList>
        </section>
      )}
      <BeliefBoard
        beliefs={beliefs.map((b) => ({
          id: b.id,
          title: b.title,
          text: beliefFull(b),
          categoryId: b.categoryId,
          autonomy: b.autonomy,
          active: b.active,
          used: usage.get(b.title) ?? 0,
          example: b.exampleReply ? { ask: b.exampleAsk, reply: b.exampleReply } : null,
          exampleModel: b.exampleModel,
        }))}
        categories={categories}
        topics={topics}
        phase1={salon.phase1HoldAll}
        serverTranscription={serverTranscription()}
      >
        <section>
          <h2 className="mb-2 text-sm font-bold text-gray-600">書くのが大変なとき（使わなくても大丈夫）</h2>
          <RowList>
            <Row href="/s/beliefs/teach" mark={<RowMark icon="mic" />} title="話して書く" />
            <Row href="/s/beliefs/file" mark={<RowMark icon="file" />} title="手持ちの資料から書く" />
          </RowList>
        </section>
      </BeliefBoard>
    </div>
  );
}
