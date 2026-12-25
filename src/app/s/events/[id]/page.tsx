import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtEventDate, jstLocal } from "@/lib/platform";
import { Icon } from "@/components/Icons";
import { PanelButton } from "@/components/SidePanel";
import { cancelEvent, saveEventMemo } from "../actions";
import { MemoTag } from "../Tags";
import { EditEvent } from "./EditEvent";

/** 予定を直す。終わった予定は、ふりかえりだけ */
export default async function EventPage({ params }: PageProps<"/s/events/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const event = await prisma.event.findFirst({ where: { id, salonId: me.salonId, cancelledAt: null }, include: { entries: { select: { client: { select: { name: true } } } } } });
  if (!event) notFound();
  const session = event.kind === "SESSION";
  const names = event.entries.map((x) => `${x.client.name}さん`).join("、");
  const past = event.startsAt <= new Date();

  return (
    <div className="max-w-xl space-y-4">
      <h1>
        <Link href="/s/events" className="inline-flex items-center gap-2 text-xl font-bold">
          <Icon name="back" />
          {past ? "ふりかえりを書く" : session ? "個別セッションを直す" : "予定を直す"}
        </Link>
      </h1>
      {past ? (
        <>
          <p className="text-sm text-gray-600">
            {(session && names) || event.title}・{fmtEventDate(event.startsAt)}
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
        <>
          {session && <p className="font-bold">{names || "相手が決まっていません"}</p>}
          <EditEvent
            id={event.id}
            who={event.entries.length === 0 ? "" : session ? names : `申し込んだ${event.entries.length}人`}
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
          {session && (
            <div className="text-center">
              <PanelButton label="取りやめる" title="この予定を取りやめますか？" buttonClass="min-h-11 p-2 text-sm text-red-700 underline">
                <p className="text-[15px] leading-relaxed">
                  {fmtEventDate(event.startsAt)}
                  {names && `の予定です。${names}の画面に「取りやめになりました」と出ます。`}
                </p>
                <form action={cancelEvent}>
                  <input type="hidden" name="id" value={event.id} />
                  <button className="btn-danger h-13 w-full text-base">取りやめる</button>
                </form>
              </PanelButton>
            </div>
          )}
        </>
      )}
    </div>
  );
}
