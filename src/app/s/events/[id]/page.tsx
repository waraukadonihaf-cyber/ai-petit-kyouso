import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtEventDate } from "@/lib/platform";
import { Icon } from "@/components/Icons";
import { saveEventNotes } from "../actions";
import { MemoTag, SharedTag } from "../Tags";

/** 予定の内容を書く。相談者に見えるものと、先生だけのメモを分ける。終わった予定は、ふりかえりだけ */
export default async function EventNotes({ params }: PageProps<"/s/events/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const event = await prisma.event.findFirst({ where: { id, salonId: me.salonId, cancelledAt: null } });
  if (!event) notFound();
  const past = event.startsAt <= new Date();

  return (
    <div className="max-w-xl space-y-4">
      <h1>
        <Link href="/s/events" className="inline-flex items-center gap-2 text-xl font-bold">
          <Icon name="back" />
          {past ? "ふりかえりを書く" : "内容を書く"}
        </Link>
      </h1>
      <p className="text-sm text-gray-600">
        {event.title}・{fmtEventDate(event.startsAt)}
      </p>
      <form action={saveEventNotes} className="space-y-4">
        <input type="hidden" name="id" value={event.id} />
        {!past && (
          <section className="space-y-3 rounded-xl bg-brand-50 p-4">
            <h2 className="flex items-center justify-between gap-2 font-bold">
              参加する人へ
              <SharedTag />
            </h2>
            <div>
              <label className="label" htmlFor="note">
                当日の内容
              </label>
              <textarea id="note" name="note" rows={5} maxLength={2000} defaultValue={event.note} className="input" placeholder="例：前半はお話、後半は質問の時間です" />
            </div>
            <div>
              <label className="label" htmlFor="bring">
                持ち物・準備
              </label>
              <textarea id="bring" name="bring" rows={2} maxLength={500} defaultValue={event.bring} className="input" placeholder="例：飲み物、書くもの" />
            </div>
          </section>
        )}
        <section className="space-y-3 rounded-xl bg-gray-100 p-4">
          <h2 className="flex items-center justify-between gap-2 font-bold">
            自分用
            <MemoTag />
          </h2>
          <div>
            <label className="label" htmlFor="memo">
              {past ? "ふりかえり・気づいたこと" : "話すこと・気づいたこと"}
            </label>
            <textarea id="memo" name="memo" rows={past ? 7 : 4} maxLength={4000} defaultValue={event.memo} className="input" />
          </div>
        </section>
        <button className="btn-primary h-13 w-full text-base">保存する</button>
      </form>
    </div>
  );
}
