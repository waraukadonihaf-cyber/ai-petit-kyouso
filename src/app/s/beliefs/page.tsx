import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { beliefUsage, topicsToTeach } from "@/lib/ideaHintData";
import { Row, RowList, RowMark } from "@/components/RowList";

const SAVED: Record<string, string> = {
  taught: "教えました。次の相談から使います。",
  updated: "保存しました。",
  style: "話し方を保存しました。",
};

export default async function BeliefsPage({ searchParams }: PageProps<"/s/beliefs">) {
  const me = await requireSalonUser("SUPPORTER");
  const { saved } = await searchParams;
  const [beliefs, usage, topics] = await Promise.all([
    prisma.belief.findMany({ where: { salonId: me.salonId }, orderBy: { createdAt: "asc" } }),
    beliefUsage(me.salonId),
    topicsToTeach(me.salonId),
  ]);
  const used = (b: { title: string }) => usage.get(b.title) ?? 0;
  const active = beliefs.filter((b) => b.active).sort((a, b) => used(b) - used(a));
  const stopped = beliefs.filter((b) => !b.active);
  const message = typeof saved === "string" ? SAVED[saved] : undefined;

  return (
    <div className="space-y-6">
      <section className="bg-sky-glow -mx-4 -mt-4 px-5 pb-6 pt-6 text-white md:mx-0 md:mt-0 md:rounded-2xl md:px-8">
        <p className="text-xs font-bold">分身に教える考え方（相談者には見えません）</p>
        <h1 className="phrase mt-2 text-[1.65rem] font-bold leading-snug">
          {active.length ? `先生の考え方を、${active.length}つ覚えています。` : "先生の考え方を、教えてください。"}
        </h1>
        {active.length > 0 ? (
          <Link href="/s/beliefs/try" className="btn mt-5 h-13 w-full bg-white text-base text-brand-700 md:w-auto md:px-8">
            分身に、試しに相談してみる
          </Link>
        ) : (
          <Link href="/s/beliefs/teach" className="btn mt-5 h-13 w-full bg-white text-base text-brand-700 md:w-auto md:px-8">
            ひとつめを教える
          </Link>
        )}
      </section>

      {message && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          {message}
        </p>
      )}

      {topics.length > 0 && (
        <section>
          <Head title="まだ答えられない相談" side={<span className="text-xs text-gray-600">この30日</span>} />
          <RowList>
            {topics.slice(0, 5).map((t) => (
              <Row
                key={t.topic}
                title={t.topic}
                note={`${t.count}件`}
                side={
                  <Link href={`/s/beliefs/teach?topic=${encodeURIComponent(t.topic)}`} className="btn-primary h-11">
                    教える
                  </Link>
                }
              />
            ))}
          </RowList>
        </section>
      )}

      <section>
        <Head
          title="教えたこと"
          side={
            <Link href="/s/beliefs/teach" className="inline-flex min-h-11 items-center text-sm font-bold text-brand-700">
              ＋ 自分で足す
            </Link>
          }
        />
        <RowList>
          {active.map((b) => (
            <Row key={b.id} href={`/s/beliefs/${b.id}`} title={b.title} note={used(b) ? `この30日で、返事に${used(b)}回使いました` : "この30日は、使っていません"} />
          ))}
          <Row href="/s/beliefs/file" mark={<RowMark icon="up" />} title="資料から教える" note="講座の資料や、ブログの原稿、ノートの写真" />
        </RowList>
        {stopped.length > 0 && (
          <details className="mt-3">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm text-gray-600">使うのを止めているもの（{stopped.length}）</summary>
            <RowList>
              {stopped.map((b) => (
                <Row key={b.id} href={`/s/beliefs/${b.id}`} title={b.title} />
              ))}
            </RowList>
          </details>
        )}
      </section>

      <section>
        <Head title="話し方と決まりごと" />
        <RowList>
          <Row href="/s/beliefs/style" mark={<RowMark icon="chat" />} title="話し方" note="呼び方、よく使う言葉、使わない言葉" />
          <Row href="/s/beliefs/rules" mark={<RowMark icon="shield" />} title="分身が答えないこと" note="身の危険、病気や薬、離婚などの法律" />
        </RowList>
      </section>
    </div>
  );
}

function Head({ title, side }: { title: string; side?: React.ReactNode }) {
  return (
    <div className="mb-2 flex min-h-8 items-center justify-between">
      <h2 className="font-bold">{title}</h2>
      {side}
    </div>
  );
}
