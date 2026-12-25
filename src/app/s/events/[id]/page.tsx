import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtEventDate, jstLocal } from "@/lib/platform";
import { Icon } from "@/components/Icons";
import { saveEventMemo } from "../actions";
import { MemoTag } from "../Tags";
import { EditEvent } from "./EditEvent";

/** 予定を直す。終わった予定は、ふりかえりだけ */
export default async function EventPage({ params }: PageProps<"/s/events/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const event = await prisma.event.findFirst({ where: { id, salonId: me.salonId, cancelledAt: null }, include: { _count: { select: { entries: true } } } });
  if (!event) notFound();
  const past = event.startsAt <= new Date();

  return (
    <div className="max-w-xl space-y-4">
      <h1>
        <Link href="/s/events" className="inline-flex items-center gap-2 text-xl font-bold">
          <Icon name="back" />
          {past ? "ふりかえりを書く" : "予定を直す"}
        </Link>
      </h1>
      {past ? (
        <>
          <p className="text-sm text-gray-600">
            {event.title}・{fmtEventDate(event.startsAt)}
          </p>
          <form action={saveEventMemo} className="space-y-4">
            <input type="hidden" name="id" value={event.id} />
            <section className="space-y-3 rounded-xl bg-gray-100 p-4">
              <label className="flex items-center justify-between gap-2 font-bold" htmlFor="memo">
                ふりかえり・気づいたこと
                <MemoTag />
              </label>
              <textarea id="memo" name="memo" rows={7} maxLength={4000} defaultValue={event.memo} className="input" />
            </section>
            <button className="btn-primary h-13 w-full text-base">保存する</button>
          </form>
        </>
      ) : (
        <EditEvent
          id={event.id}
          joined={event._count.entries}
          saved={{
            kind: event.kind,
            title: event.title,
            startsAt: jstLocal(event.startsAt),
            durationMin: String(event.durationMin),
            capacity: String(event.capacity),
            place: event.place,
            note: event.note,
            bring: event.bring,
            memo: event.memo,
          }}
        />
      )}
    </div>
  );
}
