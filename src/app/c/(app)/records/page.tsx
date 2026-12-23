import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import { MOODS, fmtEventDate, jstDay } from "@/lib/platform";
import { countLabel, dayParts, groupByDay } from "@/lib/dailyWords";
import { dayWords, wordMessages } from "@/lib/digest";
import { Icon } from "@/components/Icons";

type Item = { at: Date; kind: "consult" | "reply" | "work" | "event"; title: string; body: string; extra?: string };

export default async function RecordsPage({ searchParams }: PageProps<"/c/records">) {
  const me = await requireSalonUser("CLIENT");
  const all = (await searchParams).tab === "all";
  const tab = (on: boolean) => `flex-1 rounded-full py-2.5 text-center text-sm font-medium ${on ? "bg-fill text-on-fill" : "text-gray-600"}`;
  return (
    <div className="space-y-4">
      <h1 className="headline text-3xl">記録帳</h1>
      <nav aria-label="記録の種類" className="flex rounded-full bg-black/6 p-1">
        <Link href="/c/records" aria-current={all ? undefined : "page"} className={tab(!all)}>
          先生の言葉
        </Link>
        <Link href="/c/records?tab=all" aria-current={all ? "page" : undefined} className={tab(all)}>
          すべての記録
        </Link>
      </nav>
      {all ? <AllRecords me={me} /> : <DailyWords clientId={me.id} />}
    </div>
  );
}

/** 先生から届いた言葉を、日ごとに並べる */
async function DailyWords({ clientId }: { clientId: string }) {
  const [messages, digests] = await Promise.all([
    wordMessages(clientId, { take: 300 }),
    prisma.dailyDigest.findMany({ where: { clientId }, orderBy: { day: "desc" }, take: 300 }),
  ]);
  const days = groupByDay(messages);
  if (days.length === 0) {
    return <p className="card p-6 text-sm leading-relaxed text-gray-600">まだ届いた言葉はありません。相談に返事が届くと、日ごとにここに残ります。</p>;
  }
  const byDay = new Map(digests.map((d) => [d.day, d]));
  const today = jstDay(new Date());
  const [latest, ...older] = days;
  const top = dayParts(latest.day);

  return (
    <div className="space-y-3">
      <Link href={`/c/records/${latest.day}`} className="bg-mesh block rounded-card p-6">
        <p className="text-sm font-medium">
          {latest.day === today && <span className="mr-3">今日</span>}
          {top.month}月{top.date}日 {top.weekday}
        </p>
        <p className="phrase headline mb-6 mt-9 text-[2rem] leading-[1.36]">{dayWords(latest.messages, byDay.get(latest.day)).quote}</p>
        <p className="flex items-center justify-between text-sm font-medium">
          {countLabel(latest.messages)}
          <Icon name="next" />
        </p>
      </Link>
      {older.map(({ day, messages: list }, i) => {
        const p = dayParts(day);
        const newMonth = i === 0 || older[i - 1].day.slice(0, 7) !== day.slice(0, 7);
        return (
          <div key={day} className="space-y-3">
            {newMonth && (
              <h2 className="headline pt-4 text-xl">
                {day.slice(0, 4) !== today.slice(0, 4) && `${day.slice(0, 4)}年`}
                {p.month}月
              </h2>
            )}
            <Link href={`/c/records/${day}`} className="card flex items-start gap-4 p-5">
              <span className="w-12 shrink-0">
                <span className="headline block text-[2.1rem] leading-none">{p.date}</span>
                <span className="mt-1.5 block text-xs text-gray-600">{p.weekday}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="phrase headline block text-xl leading-normal">{dayWords(list, byDay.get(day)).quote}</span>
                <span className="mt-2 block text-xs text-gray-600">{countLabel(list)}</span>
              </span>
              <Icon name="next" className="h-4.5 w-4.5 self-center text-gray-500" />
            </Link>
          </div>
        );
      })}
    </div>
  );
}

/** 相談・ワーク・会った日を、すべて新しい順に並べる */
async function AllRecords({ me }: { me: { id: string; salonId: string } }) {
  const [salon, messages, works, entries] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.message.findMany({ where: { clientId: me.id, sender: { in: ["CLIENT", "SUPPORTER", "AI"] } }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.workEntry.findMany({ where: { clientId: me.id }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.eventEntry.findMany({ where: { clientId: me.id, event: { cancelledAt: null } }, include: { event: true }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  const items: Item[] = [
    ...messages.map<Item>((m) => ({
      at: m.createdAt,
      kind: m.sender === "CLIENT" ? "consult" : "reply",
      title: m.sender === "CLIENT" ? "相談したこと" : `${salon.supporterName}からの返信`,
      body: m.body,
    })),
    ...works.map<Item>((w) => ({
      at: w.createdAt,
      kind: "work",
      title: `ワーク：${w.prompt}`,
      body: w.body,
      extra: [w.mood ? `気持ち：${MOODS.find((m) => m.value === w.mood)?.label}` : "", w.reply ? `${salon.supporterName}から：${w.reply}` : ""]
        .filter(Boolean)
        .join("\n"),
    })),
    ...entries.map<Item>((e) => ({
      at: e.event.startsAt,
      kind: "event",
      title: e.event.startsAt > new Date() ? "これから会う予定" : "会った日",
      body: `${fmtEventDate(e.event.startsAt)}　${e.event.title}`,
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  const color: Record<Item["kind"], string> = {
    consult: "bg-gray-400",
    reply: "bg-brand-500",
    work: "bg-[#ffc46b]",
    event: "bg-[#8fb2ff]",
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">相談、ワークの答え、{salon.supporterName}と会った日が残ります。あなたと{salon.supporterName}だけが見られます。</p>
      {items.length === 0 ? (
        <p className="card text-sm text-gray-500">まだ記録はありません。ホームの「今日のワーク」から始めてみましょう。</p>
      ) : (
        <ul className="space-y-3">
          {items.map((it, i) => (
            <li key={i} className={`card space-y-1 px-6 py-5`}>
              <p className="flex items-center gap-2 text-xs text-gray-600">
                <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${color[it.kind]}`} />
                {fmtDate(it.at)}・{it.title}
              </p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{it.body}</p>
              {it.extra && <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-2 text-xs text-gray-700">{it.extra}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
