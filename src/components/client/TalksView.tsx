import Link from "next/link";
import type { Salon } from "@prisma/client";
import { jstDay } from "@/lib/platform";
import { dayParts } from "@/lib/talkText";
import { Icon } from "@/components/Icons";
import { TalkLink } from "@/components/TalkLink";
import { ChatLog, type ChatMessage } from "./ChatView";

export type TalkRow = { day: string; title: string; summary: string };

function Back({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="-ml-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium">
      <Icon name="back" />
      {children}
    </Link>
  );
}

/** これまでの話。話した日だけを、新しい順に1行ずつ */
export function TalksView({ base, talks, hasWorks = false }: { base: string; talks: TalkRow[]; hasWorks?: boolean }) {
  const thisYear = jstDay(new Date()).slice(0, 4);
  const months = [...Map.groupBy(talks, (t) => t.day.slice(0, 7))];
  return (
    <div className="space-y-4">
      <Back href={`${base}/chat`}>相談</Back>
      <div className="flex items-end justify-between gap-3">
        <h1 className="headline text-3xl">これまでの話</h1>
        {talks.some((t) => t.summary) && <span className="text-xs text-gray-600">AIが要約</span>}
      </div>
      {talks.length === 0 && (
        <>
          <p className="phrase leading-relaxed text-gray-700">話した日が、ここに並びます。</p>
          <TalkLink href={`${base}/chat`} />
        </>
      )}
      {months.map(([month, list]) => (
        <section key={month} className="space-y-3">
          <h2 className="headline pt-1 text-xl">
            {month.slice(0, 4) !== thisYear && `${month.slice(0, 4)}年`}
            {Number(month.slice(5))}月
          </h2>
          <div className="card divide-y divide-gray-100 px-5 py-1">
            {list.map((t) => {
              const p = dayParts(t.day);
              return (
                <Link key={t.day} href={`${base}/chat/talks/${t.day}`} className="flex items-center gap-4 py-4">
                  <span className="w-9 shrink-0 self-start text-center">
                    <span className="headline block text-2xl leading-none">{p.date}</span>
                    <span className="mt-1 block text-xs text-gray-600">{p.weekday}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="phrase block break-words font-medium leading-normal">{t.title}</span>
                    {t.summary && <span className="phrase mt-1 block break-words text-[13px] leading-relaxed text-gray-600">{t.summary}</span>}
                  </span>
                  <Icon name="next" className="h-4.5 w-4.5 shrink-0 text-gray-500" />
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      {hasWorks && (
        <Link href={`${base}/chat/talks/works`} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-700 underline">
          前に書いたワーク
        </Link>
      )}
    </div>
  );
}

/** 1日分の話。要約の下に、やりとりを元の文のまま出す */
export function TalkDayView({ base, talk, salon, messages }: { base: string; talk: TalkRow; salon: Salon; messages: ChatMessage[] }) {
  const p = dayParts(talk.day);
  return (
    <div>
      <Back href={`${base}/chat/talks`}>これまでの話</Back>
      <p className="mt-2 text-sm font-medium">
        {p.month}月{p.date}日 {p.weekday}曜日
      </p>
      <h1 className="phrase headline mt-1 break-words text-[1.7rem] leading-snug">{talk.title}</h1>
      {talk.summary && (
        <div className="card mt-4 px-5">
          <p className="text-xs text-gray-600">AIが要約</p>
          <p className="phrase mt-1 text-[15px] leading-relaxed">{talk.summary}</p>
        </div>
      )}
      <h2 className="headline mb-3 mt-7 text-xl">この日の話</h2>
      <div className="space-y-4">
        <ChatLog base={base} salon={salon} messages={messages} />
      </div>
    </div>
  );
}
