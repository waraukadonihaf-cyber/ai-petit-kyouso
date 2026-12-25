import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { draftScore } from "@/lib/draftScore";
import { NEED, growth, timeParts, type Growth } from "@/lib/growth";
import { daysAgo } from "@/lib/time";
import { Row, RowList, RowMark } from "@/components/RowList";

const DOTS_MAX = 60;
const STEPS = [
  ["相談が届くと、分身が下書きを作る", ""],
  ["先生は、見て直して送る", "送るのは、いつも先生です"],
  ["返事が早くなった分、支える人をふやせる", "何人ふえたかは、ここに出ます"],
];

export default async function BunshinPage() {
  const me = await requireSalonUser("SUPPORTER");
  const { salonId } = me;
  const replied = { salonId, sender: "SUPPORTER" as const };
  const [ever, people, month, ownPast] = await Promise.all([
    prisma.message.findFirst({ where: replied, select: { id: true } }),
    prisma.message.groupBy({ by: ["clientId"], where: { ...replied, createdAt: { gte: daysAgo(30) } } }),
    prisma.approvalLog.findMany({ where: { salonId, createdAt: { gte: daysAgo(30) } }, select: { choice: true, durationSec: true, level: true, originalDraft: true } }),
    prisma.approvalLog.findMany({ where: { salonId, choice: "OWN", durationSec: { not: null } }, orderBy: { createdAt: "desc" }, take: 100, select: { choice: true, durationSec: true } }),
  ]);
  const g = growth(people.length, month, ownPast);
  const score = draftScore(month.filter((l) => l.originalDraft));

  return (
    <div className="space-y-7">
      <section className="bg-sky-glow -mx-4 -mt-4 px-5 pb-7 pt-6 text-white md:mx-0 md:mt-0 md:rounded-2xl md:px-8">
        <h1 className="font-bold">
          分身<span className="ml-2 text-xs font-normal">相談者には見えません</span>
        </h1>
        {ever ? (
          <>
            <p className="mt-5 text-sm font-bold">この30日に支えた人</p>
            <p className="mt-1 text-[5.5rem] font-bold leading-none tracking-tighter tabular-nums">
              {g.people}
              <span className="ml-2 text-3xl tracking-normal">人</span>
            </p>
            <Grown g={g} />
          </>
        ) : (
          <p className="phrase mt-6 text-[1.75rem] font-bold leading-snug">返事の下書きを分身が作ります。空いた時間で、次の人を支えられます。</p>
        )}
      </section>

      {!ever && (
        <ol className="space-y-5">
          {STEPS.map(([title, note], i) => (
            <li key={title} className="flex gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800">{i + 1}</span>
              <div className="pt-1">
                <p className="phrase font-bold leading-snug">{title}</p>
                {note && <p className="phrase mt-1 text-sm text-gray-600">{note}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}

      {g.compare && (
        <section>
          <h2 className="mb-3 text-lg font-bold">1つの返事にかかる時間</h2>
          <dl className="grid grid-cols-2 divide-x divide-gray-200 border-y border-gray-200 py-4">
            <Time label="自分で書く" sec={g.compare.ownSec} />
            <Time label="分身の下書きから" sec={g.compare.draftSec} main />
          </dl>
          <p className="phrase mt-2 text-xs leading-relaxed text-gray-600">
            相談を開いてから送るまでの時間です。
            {g.compare.alone !== null && "「ひとりで全部書いていたら」は、この時間から出した目安です。"}
          </p>
        </section>
      )}

      <Link href="/s/invites" className="btn-primary h-13 w-full text-base md:w-80">
        {ever ? "相談者を招待する" : "最初の相談者を招待する"}
      </Link>

      <RowList>
        <Row href="/s/beliefs/inside" mark={<RowMark icon="people" />} title="分身の中身" note="人格と考え方" />
        {score.total > 0 && <Row href="/s/beliefs/score" mark={<RowMark icon="check" />} title={`下書きのまま送れた返事　${score.asIs}件`} note={`この30日の${score.total}件のうち`} />}
        <Row href="/s/beliefs/try" mark={<RowMark icon="chat" />} title="分身に、試しに相談してみる" />
      </RowList>
    </div>
  );
}

/** 数字がそろったら、ひとりのときとくらべる。そろうまでは、あと何件かを出す */
function Grown({ g }: { g: Growth }) {
  if (!g.compare) {
    const left = [g.ownLeft && `自分で書いた返事があと${g.ownLeft}件`, g.draftLeft && `分身の下書きからの返事があと${g.draftLeft}件`].filter(Boolean);
    return (
      <div className="mt-5 max-w-md">
        <p className="phrase text-sm leading-relaxed">{left.join("、")}たまると、分身で何人ふえたかが出ます</p>
        <div aria-hidden className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-white/30">
          <div className="h-full rounded-full bg-white" style={{ width: `${((2 * NEED - g.ownLeft - g.draftLeft) / (2 * NEED)) * 100}%` }} />
        </div>
      </div>
    );
  }
  if (g.compare.alone === null) return null;
  const dots = g.people <= DOTS_MAX;
  return (
    <div className="mt-6 max-w-md space-y-4">
      <div>
        <p className="text-sm">ひとりで全部書いていたら {g.compare.alone}人</p>
        {dots && <Dots n={g.compare.alone} color="bg-white/45" />}
      </div>
      <div>
        <p className="text-sm font-bold">同じ時間で、分身と {g.people}人</p>
        {dots && <Dots n={g.people} color="bg-white" />}
      </div>
    </div>
  );
}

function Dots({ n, color }: { n: number; color: string }) {
  return (
    <div aria-hidden className="mt-2 flex flex-wrap gap-1.5">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`h-5 w-5 rounded-full ${color}`} />
      ))}
    </div>
  );
}

function Time({ label, sec, main = false }: { label: string; sec: number; main?: boolean }) {
  const [n, unit] = timeParts(sec);
  return (
    <div className={main ? "pl-5" : ""}>
      <dt className="text-xs text-gray-600">{label}</dt>
      <dd className={`mt-1 text-3xl font-bold tabular-nums ${main ? "text-brand-700" : "text-gray-600"}`}>
        {n}
        <span className="ml-0.5 text-base">{unit}</span>
      </dd>
    </div>
  );
}
