import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { salonCategories } from "@/lib/beliefStore";
import { beliefFull } from "@/lib/beliefText";
import { asIsRate, draftScore } from "@/lib/draftScore";
import { beliefUsage, topicsToTeach } from "@/lib/ideaHintData";
import { personaOf } from "@/lib/persona";
import { daysAgo } from "@/lib/time";
import { serverTranscription } from "@/lib/transcribe";
import { teachableIdeas } from "@/lib/teachIdea";
import { Icon, type IconName } from "@/components/Icons";
import { Row, RowList, RowMark } from "@/components/RowList";
import { BeliefBoard } from "./BeliefBoard";
import { PersonaText } from "./persona/PersonaText";

const SAVED: Record<string, string> = {
  taught: "保存しました。次の相談から使います。",
  persona: "人格を保存しました。次の相談から使います。",
};

export default async function BeliefsPage({ searchParams }: PageProps<"/s/beliefs">) {
  const me = await requireSalonUser("SUPPORTER");
  const { saved } = await searchParams;
  const [salon, beliefs, categories, usage, topics, logs, oldLogs, scenes, stored] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.belief.findMany({ where: { salonId: me.salonId }, orderBy: { createdAt: "asc" } }),
    salonCategories(me.salonId),
    beliefUsage(me.salonId),
    topicsToTeach(me.salonId),
    prisma.approvalLog.findMany({ where: { salonId: me.salonId, originalDraft: { not: "" }, createdAt: { gte: daysAgo(30) } }, select: { choice: true, level: true } }),
    prisma.approvalLog.findMany({ where: { salonId: me.salonId, originalDraft: { not: "" }, createdAt: { gte: daysAgo(60), lt: daysAgo(30) } }, select: { choice: true, level: true } }),
    prisma.replyScene.findMany({ where: { salonId: me.salonId }, orderBy: { createdAt: "asc" } }),
    teachableIdeas(me.salonId),
  ]);
  const count = beliefs.filter((b) => b.active).length;
  const score = draftScore(logs);
  const rate = asIsRate(score);
  const before = asIsRate(draftScore(oldLogs));
  const asked = topics.reduce((n, t) => n + t.count, 0);
  const untaught = stored.filter((i) => !i.taught).length;
  const ways: { href: string; icon: IconName; title: string; note: string; n: string }[] = [
    ...(asked ? [{ href: "#topics", icon: "chat" as const, title: "答えられなかった相談に答える", note: topics.slice(0, 2).map((t) => `${t.topic} ${t.count}件`).join("、"), n: `${asked}件` }] : []),
    ...(score.edited ? [{ href: "/s/beliefs/score#fixes", icon: "check" as const, title: "直した返事を、考え方に足す", note: "この30日に、先生が直して送った返事", n: `${score.edited}件` }] : []),
    ...(untaught ? [{ href: "/s/beliefs/store", icon: "book" as const, title: "倉庫の資料から教える", note: "「先生の考え方」の資料や文章を使う", n: `${untaught}つ` }] : []),
  ];
  const message = typeof saved === "string" ? SAVED[saved] : undefined;
  const persona = personaOf(salon, scenes);

  return (
    <div className="space-y-6">
      <section className="bg-sky-glow -mx-4 -mt-4 px-5 pb-6 pt-6 text-white md:mx-0 md:mt-0 md:rounded-2xl md:px-8">
        <h1 className="font-bold">
          分身<span className="ml-2 text-xs font-normal">相談者には見えません</span>
        </h1>
        {score.total === 0 ? (
          <p className="phrase mt-4 text-[1.5rem] font-bold leading-snug md:text-[1.65rem]">
            {count ? `分身は、いまこの${count}つの考え方で返事を書いています。` : "先生の考え方を書くと、分身がそれをもとに返事を書きます。"}
          </p>
        ) : (
          <>
            <p className="phrase mt-5 text-sm font-bold">分身の下書きを、先生が直さずに送れた{rate === null ? "数" : "割合"}</p>
            <p className="mt-1 text-[5rem] font-bold leading-none tracking-tighter tabular-nums">
              {rate ?? score.asIs}
              <span className="ml-2 text-2xl tracking-normal">{rate === null ? `件（${score.total}件中）` : "%"}</span>
            </p>
            <p className="phrase mt-3 text-sm">
              {rate === null ? "この30日の返事です。10件をこえると、割合で出ます。" : `この30日で、${score.total}件中${score.asIs}件${before === null ? "" : `（その前の30日は${before}%）`}`}
            </p>
            <Link href="/s/beliefs/score" className="mt-1 inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4">
              くわしい成績を見る
            </Link>
          </>
        )}
      </section>
      {message && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          {message}
        </p>
      )}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">分身の人格</h2>
          <Link href="/s/beliefs/persona" className="inline-flex min-h-11 items-center pl-3 text-sm font-bold text-brand-700">
            {persona ? "直す" : "決める"}
          </Link>
        </div>
        <div className="rounded-xl border border-gray-200 p-4 text-[15px] leading-[1.9]">
          {persona ? <PersonaText text={persona} /> : <p className="phrase text-gray-600">まだ決めていません。分身は、先生が直した返事に合わせて話します。</p>}
        </div>
      </section>
      {ways.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-bold">精度を上げるには</h2>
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
      <h2 className="text-lg font-bold">分身が使う考え方{count > 0 && ` ${count}`}</h2>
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
        <RowList>
          <Row href="/s/beliefs/rules" mark={<RowMark icon="shield" />} title="分身が答えないこと" note="身の危険、病気や薬、離婚などの法律" />
        </RowList>
        <section>
          <h2 className="mb-2 text-sm font-bold text-gray-600">書くのが大変なとき（使わなくても大丈夫）</h2>
          <RowList>
            <Row href="/s/beliefs/teach" mark={<RowMark icon="mic" />} title="話して書く" />
            <Row href="/s/beliefs/file" mark={<RowMark icon="file" />} title="手持ちの資料から書く" />
            <Row href="/s/beliefs/try" mark={<RowMark icon="chat" />} title="分身に、試しに相談してみる" />
          </RowList>
        </section>
      </BeliefBoard>
    </div>
  );
}
