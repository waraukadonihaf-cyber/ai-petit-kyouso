import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { draftScore } from "@/lib/draftScore";
import { dayLabel, daysAgo } from "@/lib/time";
import { BackHead } from "@/components/BackHead";
import { Row, RowList } from "@/components/RowList";

const FEW = 5;
const MANY = 100;

export default async function ScorePage({ searchParams }: PageProps<"/s/beliefs/score">) {
  const me = await requireSalonUser("SUPPORTER");
  const all = (await searchParams).all === "1";
  const edited = { salonId: me.salonId, choice: "EDIT_SEND" as const };
  const [logs, fixes, fixCount] = await Promise.all([
    prisma.approvalLog.findMany({ where: { salonId: me.salonId, originalDraft: { not: "" }, createdAt: { gte: daysAgo(30) } }, select: { choice: true, level: true } }),
    prisma.approvalLog.findMany({ where: edited, orderBy: { createdAt: "desc" }, take: all ? MANY : FEW, include: { holdItem: { select: { client: { select: { name: true } } } } } }),
    prisma.approvalLog.count({ where: edited }),
  ]);
  const score = draftScore(logs);
  const bars = [
    { color: "bg-fill", label: "直さずに送った", n: score.asIs },
    { color: "bg-brand-400", label: "文を直して送った", n: score.edited },
    { color: "bg-gray-300", label: "先生が自分で返した", n: score.own },
  ];

  return (
    <div className="max-w-xl space-y-7">
      <BackHead href="/s/beliefs" title="分身の下書きの成績" />
      {score.total === 0 ? (
        <p className="phrase rounded-xl bg-brand-50 p-4 text-sm leading-relaxed text-brand-900">この30日に送った返事が、まだありません。相談に返すと、下書きをどのくらいそのまま使えたかが出ます。</p>
      ) : (
        <>
          <section>
            <h2 className="text-sm font-bold">この30日で、直さずに送れた下書き</h2>
            <p className="mt-1 text-[4.5rem] font-bold leading-none tracking-tight">
              {score.asIs}
              <span className="ml-2 text-xl tracking-normal">件（{score.total}件中）</span>
            </p>
            <div aria-hidden className="mt-5 flex h-4 gap-0.5 overflow-hidden rounded-full">
              {bars.map((b) => b.n > 0 && <span key={b.label} className={b.color} style={{ flexGrow: b.n }} />)}
            </div>
            <ul className="mt-3 space-y-2 text-[15px]">
              {bars.map((b) => (
                <li key={b.label} className="flex items-center gap-2.5">
                  <span aria-hidden className={`h-3 w-3 rounded-full ${b.color}`} />
                  <span className="flex-1">{b.label}</span>
                  <b>{b.n}件</b>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-lg font-bold">どこまで任せられそう？</h2>
            <p className="phrase mb-3 mt-1 text-xs leading-relaxed text-gray-600">返事がすすめる行動の重さごとに、直さずに送れた件数です</p>
            <ul className="space-y-3 text-sm">
              {score.levels.map((l) => (
                <li key={l.label} className="flex items-center gap-3">
                  <span className="phrase w-36 shrink-0 font-bold leading-snug">{l.label}</span>
                  <span aria-hidden className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-200">
                    <span className="block h-full rounded-full bg-fill" style={{ width: `${l.total ? (l.asIs / l.total) * 100 : 0}%` }} />
                  </span>
                  <span className="w-20 shrink-0 text-right">{l.total ? <b>{`${l.total}件中${l.asIs}件`}</b> : <span className="text-gray-600">まだなし</span>}</span>
                </li>
              ))}
            </ul>
            <p className="phrase mt-3 text-xs leading-relaxed text-gray-600">別居・離婚など、取り返しのつかない決断は、いつも先生が見ます。</p>
          </section>
        </>
      )}
      {fixes.length > 0 && (
        <section id="fixes" className="scroll-mt-4">
          <div className="mb-1 flex min-h-11 items-center justify-between">
            <h2 className="text-lg font-bold">先生が直した返事</h2>
            {!all && fixCount > FEW && (
              <Link href="/s/beliefs/score?all=1" className="inline-flex min-h-11 items-center pl-3 text-sm font-bold text-brand-700">
                すべて見る（{fixCount}）
              </Link>
            )}
          </div>
          <RowList>
            {fixes.map((f) => (
              <Row key={f.id} href={`/s/beliefs/score/${f.id}`} title={`${f.holdItem.client.name}さんへの返事`} note={`${dayLabel(f.createdAt)}${f.note ? `・「${f.note}」` : ""}`} />
            ))}
          </RowList>
          {all && fixCount > MANY && <p className="mt-2 text-xs text-gray-600">新しい{MANY}件を出しています。それより前は、下のファイルで見られます。</p>}
        </section>
      )}
      {/* ファイルを受け取るリンクなので、画面の切りかえに使う Link にはしない */}
      <a href="/api/export/approval-logs" className="flex min-h-11 items-center justify-center text-sm font-bold text-gray-600">
        記録をファイルで保存する（CSV）
      </a>
    </div>
  );
}
