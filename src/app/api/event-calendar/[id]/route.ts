import { currentUser } from "@/lib/auth";
import { clientEvent } from "@/lib/eventData";
import { eventCalendar } from "@/lib/events";

/** 自分の予約を、スマホやパソコンのカレンダーに入れるためのファイル。申し込んだ本人だけが開ける（参加方法が入るため） */
export async function GET(_req: Request, ctx: RouteContext<"/api/event-calendar/[id]">) {
  const { id } = await ctx.params;
  const me = await currentUser();
  const found = me?.role === "CLIENT" && me.salonId ? await clientEvent(me.salonId, me.id, id) : null;
  if (!found?.joined) return new Response("見つかりません", { status: 404 });
  return new Response(eventCalendar(found.event, new Date()), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="yoyaku.ics"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
