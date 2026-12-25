import type { Event, Salon } from "@prisma/client";
import { CLIENT_BASE } from "@/lib/clientBase";
import type { WordMessage } from "@/lib/talkText";
import { eventTime, untilLabel, type ClientEvents, type MovedEvent } from "@/lib/events";
import type { ShownIdea } from "@/lib/ideas";
import { Icon } from "@/components/Icons";
import { SalonFace } from "@/components/SalonFace";
import { TalkLink } from "@/components/TalkLink";
import { CancelledNotice, MovedNotice, dateParts } from "./EventParts";
import { HomeRow, IdeaHomeRow } from "./HomeRow";
import { ReplyCard } from "./ReplyCard";

/** 相談者のホーム。スマホの1画面におさめる。base が /c でないときは、先生が見る見本（送れない） */
export function HomeView({
  base,
  me,
  salon,
  pending,
  usual,
  unread,
  events,
  cancelled,
  moved,
  idea,
}: {
  base: string;
  me: { name: string; diagnosis: unknown };
  salon: Salon & { photo: { updatedAt: Date } | null };
  /** 返事を待っている相談がある */
  pending: boolean;
  /** 先生のいつもの返事の早さ（例：半日）。目安を出せないときは null */
  usual: string | null;
  /** まだ「相談」の画面で見ていない、先生からの返事 */
  unread: WordMessage[];
  events: ClientEvents;
  /** 申し込んだあと、先生が取りやめた予定 */
  cancelled: Event[];
  /** 申し込んだあと、日時が変わった予定 */
  moved: MovedEvent[];
  idea: ShownIdea | null;
}) {
  const replied = unread.length > 0;
  // いちばん上の大きな文字は、相談がいまどうなっているか
  const now = replied
    ? { title: `${salon.supporterName}から\n返事が届きました`, note: "" }
    : pending
      ? { title: `${salon.supporterName}に届きました`, note: usual ? `いつもは、${usual}くらいで返しています` : "お返事をお待ちください" }
      : { title: "いつでも相談してください", note: "" };
  const next = events.mine[0];
  const askDiagnosis = !me.diagnosis && base === CLIENT_BASE;

  return (
    <div className="space-y-3">
      {/* 画面の上いっぱいに広がる、にじんだ色 */}
      <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-[30rem] [mask-image:linear-gradient(#000_60%,transparent)]" />
      <div className="flex items-center justify-between gap-3 text-[15px] font-medium">
        <span>{me.name}さん</span>
        {/* 返事が届いたときは、すぐ下に大きく顔が出る */}
        {!replied && <SalonFace salon={salon} className="h-11 w-11 rounded-full ring-2 ring-white/80" />}
      </div>
      <section className="pb-5 pt-8">
        <h1 className="phrase headline whitespace-pre-line text-[2.2rem] leading-[1.32]">{now.title}</h1>
        {now.note && <p className="phrase mt-3 break-words text-[15px] leading-relaxed">{now.note}</p>}
      </section>
      {moved.map((m) => (
        <MovedNotice key={m.event.id} event={m.event} from={m.from} base={base} />
      ))}
      {cancelled.map((e) => (
        <CancelledNotice key={e.id} event={e} supporterName={salon.supporterName} />
      ))}
      {replied ? <ReplyCard href={`${base}/chat`} salon={salon} unread={unread} /> : <TalkLink href={`${base}/chat`} />}
      {(next || askDiagnosis || idea) && (
        <div className="card divide-y divide-gray-100 px-5 py-1.5">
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
          {idea && <IdeaHomeRow idea={idea} by={salon.supporterName} waiting={pending} base={base} />}
        </div>
      )}
    </div>
  );
}
