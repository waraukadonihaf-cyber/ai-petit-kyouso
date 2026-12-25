import type { Event, Salon } from "@prisma/client";
import { DEFAULT_WORD } from "@/lib/platform";
import { CLIENT_BASE } from "@/lib/clientBase";
import { pickQuote, type WordMessage } from "@/lib/dailyWords";
import { eventTime, untilLabel, type ClientEvents } from "@/lib/events";
import type { ShownIdea } from "@/lib/ideas";
import { Icon } from "@/components/Icons";
import { SalonFace } from "@/components/SalonFace";
import { TalkLink } from "@/components/TalkLink";
import { CancelledNotice, dateParts } from "./EventParts";
import { HomeRow, IdeaHomeRow } from "./HomeRow";

/** 相談者のホーム。スマホの1画面におさめる。base が /c でないときは、先生が見る見本（送れない） */
export function HomeView({
  base,
  me,
  salon,
  pending,
  unread,
  events,
  cancelled,
  idea,
}: {
  base: string;
  me: { name: string; diagnosis: unknown };
  salon: Salon & { photo: { updatedAt: Date } | null };
  pending: number;
  /** まだ「相談」の画面で見ていない、先生からの返事 */
  unread: WordMessage[];
  events: ClientEvents;
  /** 申し込んだあと、先生が取りやめた予定 */
  cancelled: Event[];
  idea: ShownIdea | null;
}) {
  const next = events.mine[0];
  const askDiagnosis = !me.diagnosis && base === CLIENT_BASE;

  return (
    <div className="space-y-3">
      {/* 画面の上いっぱいに広がる、にじんだ色 */}
      <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-[30rem] [mask-image:linear-gradient(#000_60%,transparent)]" />
      <h1 className="flex items-center justify-between gap-3 text-[15px] font-medium">
        <span>{me.name}さん、おかえりなさい</span>
        <SalonFace salon={salon} className="h-11 w-11 rounded-full ring-2 ring-white/80" />
      </h1>
      <section className="pb-5 pt-8">
        <p className="text-[13px] font-medium">{salon.supporterName}の、今日のことば</p>
        <p className="phrase headline mt-3 text-[2.35rem] leading-[1.32]">{salon.dailyWord || DEFAULT_WORD}</p>
      </section>
      {cancelled.map((e) => (
        <CancelledNotice key={e.id} event={e} supporterName={salon.supporterName} />
      ))}
      <TalkLink href={`${base}/chat`} />
      {pending > 0 && (
        <p className="flex items-center justify-center gap-2 py-1 text-[13px] text-gray-800">
          <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />
          {salon.supporterName}が、あなたの相談を確認中です
        </p>
      )}

      {(unread.length > 0 || next || askDiagnosis || idea) && (
        <div className="card divide-y divide-gray-100 px-5 py-1.5">
          {unread.length > 0 && (
            <HomeRow
              href={`${base}/chat`}
              mark={<Icon name="chat" />}
              markClass="bg-fill text-on-fill"
              label={`${salon.supporterName}から返事です`}
              title={pickQuote(unread)}
            />
          )}
          {next && (
            <HomeRow
              href={`${base}/events/${next.id}`}
              mark={
                <>
                  <span className="headline text-xl leading-none">{dateParts(next.startsAt).day}</span>
                  <span className="mt-1 text-[11px] leading-none">{dateParts(next.startsAt).weekday}</span>
                </>
              }
              label={`次に会う予定・${untilLabel(next.startsAt, new Date())}`}
              title={`${eventTime(next.startsAt)}から　${next.title}`}
            />
          )}
          {askDiagnosis && <HomeRow href="/c/start" mark={<Icon name="check" />} label="あなたのことを知るために" title="かんたん悩み診断に答える" />}
          {idea && <IdeaHomeRow idea={idea} by={salon.supporterName} waiting={pending > 0} base={base} />}
        </div>
      )}
    </div>
  );
}
