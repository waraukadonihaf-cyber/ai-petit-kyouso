import type { ReactNode } from "react";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { newEntries } from "@/lib/news";
import { fmtEventDate } from "@/lib/platform";
import { agoLabel } from "@/lib/time";
import { Icon } from "@/components/Icons";
import { Row, RowList, RowMark } from "@/components/RowList";

const names = (list: { client: { name: string } }[]) => [...new Set(list.map((x) => `${x.client.name}さん`))].join("、");

/** お知らせ。届いたものを1か所にまとめる。返事をすると「すんだもの」に移る */
export default async function NewsPage() {
  const me = await requireSalonUser("SUPPORTER");
  const client = { select: { name: true } };
  const [holds, works, entries, replied, repliedWorks] = await Promise.all([
    prisma.holdItem.findMany({
      where: { salonId: me.salonId, status: "PENDING" },
      select: { id: true, reason: true, createdAt: true, client },
      orderBy: { createdAt: "desc" },
    }),
    prisma.workEntry.findMany({ where: { salonId: me.salonId, reply: "" }, select: { createdAt: true, client }, orderBy: { createdAt: "desc" } }),
    newEntries(me.salonId, me.id),
    prisma.approvalLog.findMany({
      where: { salonId: me.salonId },
      select: { id: true, createdAt: true, holdItem: { select: { client } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.workEntry.findMany({
      where: { salonId: me.salonId, reply: { not: "" }, repliedAt: { not: null } },
      select: { id: true, repliedAt: true, client },
      orderBy: { repliedAt: "desc" },
      take: 5,
    }),
  ]);
  const caution = holds.filter((h) => h.reason === "CAUTION");
  const direct = holds.filter((h) => h.reason === "DIRECT");
  const consults = holds.filter((h) => h.reason !== "CAUTION" && h.reason !== "DIRECT");
  const total = holds.length + works.length + entries.length;
  const done = [
    ...replied.map((l) => ({ id: l.id, at: l.createdAt, text: `${l.holdItem.client.name}さんの相談に返しました` })),
    ...repliedWorks.map((w) => ({ id: w.id, at: w.repliedAt!, text: `${w.client.name}さんのワークに返しました` })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 5);

  return (
    <div className="max-w-xl space-y-5">
      <h1>
        <Link href="/s" className="inline-flex items-center gap-2 text-xl font-bold">
          <Icon name="back" />
          お知らせ
        </Link>
      </h1>
      <section>
        <h2 className="mb-2 font-bold">まだのもの　{total}件</h2>
        {total === 0 ? (
          <p className="card text-sm text-gray-600">新しいお知らせはありません。</p>
        ) : (
          <>
            <RowList>
              {caution.map((h) => (
                <Row
                  key={h.id}
                  urgent
                  href={`/s/queue?id=${h.id}`}
                  mark={<RowMark icon="bell" urgent />}
                  title="要注意の相談が届きました"
                  note={`${h.client.name}さん`}
                  end={<Ago at={h.createdAt} />}
                />
              ))}
              {direct.map((h) => (
                <Row
                  key={h.id}
                  href={`/s/queue?id=${h.id}`}
                  mark={<RowMark icon="chat" />}
                  title="直接話したい、と届きました"
                  note={`${h.client.name}さん`}
                  end={<Ago at={h.createdAt} />}
                />
              ))}
              {consults.length > 0 && (
                <Row
                  href="/s/queue"
                  mark={<RowMark icon="chat" />}
                  title={`相談が${consults.length}件あります`}
                  note={names(consults)}
                  end={<Ago at={consults[0].createdAt} />}
                />
              )}
              {works.length > 0 && (
                <Row
                  href="/s/works"
                  mark={<RowMark icon="book" />}
                  title={`ワークの回答が${works.length}件あります`}
                  note={names(works)}
                  end={<Ago at={works[0].createdAt} />}
                />
              )}
              {entries.map((e) => (
                <Row
                  key={e.id}
                  href="/s/events"
                  mark={<RowMark icon="calendar" />}
                  title={`「${e.event.title}」に申し込みがありました`}
                  note={`${e.client.name}さん・${fmtEventDate(e.event.startsAt)}`}
                  end={<Ago at={e.createdAt} />}
                />
              ))}
            </RowList>
            <p className="mt-2 text-xs text-gray-600">返事をすると、「すんだもの」に移ります。申し込みは、予定の画面を開くと消えます。</p>
          </>
        )}
      </section>
      {done.length > 0 && (
        <section>
          <h2 className="mb-2 font-bold">すんだもの</h2>
          <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white text-sm text-gray-600 shadow-xs">
            {done.map((d) => (
              <li key={d.id} className="flex justify-between gap-3 px-4 py-3">
                {d.text}
                <Ago at={d.at} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <Link href="/s/notify" className="btn-secondary w-full">
        <Icon name="bell" className="h-4 w-4" />
        スマホへの通知を決める
      </Link>
    </div>
  );
}

function Ago({ at }: { at: Date }): ReactNode {
  return <span className="shrink-0 self-start pt-0.5 text-xs text-gray-600">{agoLabel(at)}</span>;
}
