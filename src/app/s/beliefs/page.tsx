import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { salonCategories } from "@/lib/beliefStore";
import { beliefFull, splitWords } from "@/lib/beliefText";
import { draftScore } from "@/lib/draftScore";
import { beliefUsage, topicsToTeach } from "@/lib/ideaHintData";
import { EMOJIS, LENGTHS, TONES, callName, optionLabel } from "@/lib/replyStyle";
import { daysAgo } from "@/lib/time";
import { serverTranscription } from "@/lib/transcribe";
import { Row, RowList, RowMark } from "@/components/RowList";
import { BeliefBoard } from "./BeliefBoard";

const SAVED: Record<string, string> = {
  taught: "保存しました。次の相談から使います。",
  style: "話し方を保存しました。",
};

export default async function BeliefsPage({ searchParams }: PageProps<"/s/beliefs">) {
  const me = await requireSalonUser("SUPPORTER");
  const { saved } = await searchParams;
  const [salon, beliefs, categories, usage, topics, logs, scenes] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.belief.findMany({ where: { salonId: me.salonId }, orderBy: { createdAt: "asc" } }),
    salonCategories(me.salonId),
    beliefUsage(me.salonId),
    topicsToTeach(me.salonId),
    prisma.approvalLog.findMany({ where: { salonId: me.salonId, createdAt: { gte: daysAgo(30) } }, select: { choice: true, level: true } }),
    prisma.replyScene.count({ where: { salonId: me.salonId } }),
  ]);
  const count = beliefs.filter((b) => b.active).length;
  const score = draftScore(logs);
  const message = typeof saved === "string" ? SAVED[saved] : undefined;
  const words = splitWords(salon.wordsUse);
  const style = [
    ["口調", optionLabel(TONES, salon.tone)],
    ["長さ", optionLabel(LENGTHS, salon.replyLength)],
    ["絵文字", optionLabel(EMOJIS, salon.emoji)],
    ["呼び方", callName(salon.howToCall, "さくら")],
  ];

  return (
    <div className="space-y-6">
      <section className="bg-sky-glow -mx-4 -mt-4 px-5 pb-6 pt-6 text-white md:mx-0 md:mt-0 md:rounded-2xl md:px-8">
        <p className="text-xs font-bold">分身が使う考え方（相談者には見えません）</p>
        <h1 className="phrase mt-2 text-[1.5rem] font-bold leading-snug md:text-[1.65rem]">
          {count ? `分身は、いまこの${count}つの考え方で返事を書いています。` : "先生の考え方を書くと、分身がそれをもとに返事を書きます。"}
        </h1>
      </section>
      {message && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          {message}
        </p>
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
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">話し方</h2>
            <Link href="/s/beliefs/style" className="inline-flex min-h-11 items-center pl-3 text-sm font-bold text-brand-700">
              直す
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-3 rounded-xl border border-gray-200 p-4 sm:grid-cols-4">
            {style.map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-xs text-gray-600">{k}</dt>
                <dd className="mt-0.5 break-words text-[15px] font-bold">{v}</dd>
              </div>
            ))}
            {words.length > 0 && (
              <div className="col-span-full">
                <dt className="mb-1.5 text-xs text-gray-600">よく使う言葉</dt>
                <dd className="flex flex-wrap gap-2 text-sm font-bold text-brand-800">
                  {words.map((w) => (
                    <span key={w} className="max-w-full break-words rounded-2xl bg-brand-100 px-3 py-1.5">
                      {w}
                    </span>
                  ))}
                </dd>
              </div>
            )}
          </dl>
          <div className="mt-3">
            <RowList>
              <Row href="/s/beliefs/style#scenes" mark={<RowMark icon="chat" />} title="こんなとき、どう返す？" note={scenes ? `${scenes}つの場面を決めています` : "つらい気持ち、あいさつ、お礼など"} />
              <Row href="/s/beliefs/rules" mark={<RowMark icon="shield" />} title="分身が答えないこと" note="身の危険、病気や薬、離婚などの法律" />
            </RowList>
          </div>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold">分身の下書きの成績</h2>
          <RowList>
            <Row
              href="/s/beliefs/score"
              mark={<RowMark icon="check" />}
              title={<span className="phrase">{score.total ? `この30日、${score.total}件中${score.asIs}件を直さずに送りました` : "返事を送ると、ここに成績が出ます"}</span>}
              note="どこまで任せられそうか、先生が直した返事"
            />
          </RowList>
        </section>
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
