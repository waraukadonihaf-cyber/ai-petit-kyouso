import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { DEFAULT_WORD, DEFAULT_WORK, MOODS, fmtEventDate, jstDay, seatsLeft, workStreak } from "@/lib/platform";
import { daysAgo } from "@/lib/time";
import { Icon } from "@/components/Icons";
import { IdeaCard } from "@/components/IdeaCard";
import { MoodLine } from "@/components/MoodLine";
import { MoodSlider } from "@/components/MoodSlider";
import { SalonFace } from "@/components/SalonFace";
import { dayWords, wordMessages } from "@/lib/digest";
import { TalkLink } from "@/components/TalkLink";
import { joinEvent, submitWork } from "../actions";

export default async function ClientHome({ searchParams }: PageProps<"/c">) {
  const me = await requireSalonUser("CLIENT");
  const sp = await searchParams;
  const today = jstDay(new Date());
  const [salon, pending, lastReply, works, events, todayMessages, todayDigest] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } }),
    prisma.holdItem.count({ where: { clientId: me.id, status: "PENDING" } }),
    prisma.message.findFirst({
      where: { clientId: me.id, sender: { in: ["SUPPORTER", "AI"] } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.workEntry.findMany({
      where: { clientId: me.id, createdAt: { gte: daysAgo(60) } },
      orderBy: { day: "desc" },
    }),
    prisma.event.findMany({
      where: { salonId: me.salonId, cancelledAt: null, startsAt: { gt: new Date() } },
      include: { entries: { select: { clientId: true } } },
      orderBy: { startsAt: "asc" },
      take: 2,
    }),
    wordMessages(me.id, { day: today }),
    prisma.dailyDigest.findUnique({ where: { clientId_day: { clientId: me.id, day: today } } }),
  ]);

  const todayEntry = works.find((w) => w.day === today);
  const streak = workStreak(
    works.map((w) => w.day),
    today,
  );
  const recentMoods = works.filter((w) => w.mood).slice(0, 7);
  const moodTrend = moodSummary(recentMoods.map((w) => w.mood!));
  const lastWithReply = works.find((w) => w.reply);
  const editing = sp.edit === "1";

  return (
    <div className="space-y-3">
      {/* 画面の上いっぱいに広がる、にじんだ色 */}
      <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-[30rem] [mask-image:linear-gradient(#000_60%,transparent)]" />
      <h1 className="flex items-center justify-between gap-3 text-[15px] font-medium">
        <span>{me.name}さん、おかえりなさい</span>
        <SalonFace salon={salon} className="h-11 w-11 rounded-full ring-2 ring-white/80" />
      </h1>
      <section className="pb-4 pt-8">
        <p className="text-[13px] font-medium">{salon.supporterName}の、今日のことば</p>
        <p className="phrase headline mt-3 text-[2.35rem] leading-[1.32]">{salon.dailyWord || DEFAULT_WORD}</p>
      </section>
      <TalkLink href="/c/chat" />

      {pending > 0 && (
        <p className="rounded-card bg-white px-6 py-4 text-sm text-brand-950">{salon.supporterName}が、あなたの相談を確認中です。</p>
      )}
      {todayMessages.length > 0 ? (
        <Link href={`/c/records/${today}`} className="card block p-6">
          <span className="block text-[13px] text-gray-600">今日、あなたに届いた言葉</span>
          <span className="phrase headline mb-4 mt-2 block text-[1.6rem] leading-snug">{dayWords(todayMessages, todayDigest).quote}</span>
          <span className="flex items-center justify-between border-t border-gray-200 pt-3.5 text-sm font-medium">
            今日のメッセージを見返す
            <Icon name="next" />
          </span>
        </Link>
      ) : (
        pending === 0 &&
        lastReply && (
          <Link href="/c/chat" className="flex items-center justify-between rounded-card bg-white px-6 py-4 text-sm font-medium">
            {salon.supporterName}から返信が届いています<Icon name="next" />
          </Link>
        )
      )}

      <IdeaCard salon={salon} waiting={pending > 0} />

      <section className="card space-y-4 p-6" id="work">
        <div>
          <h2 className="headline text-xl">今日のワーク（3分）</h2>
          <p className="phrase mt-1 text-sm leading-relaxed">{salon.dailyWork || DEFAULT_WORK}</p>
        </div>
        {sp.work === "saved" && <p className="rounded-lg bg-brand-50 p-2 text-xs text-brand-900">書けました。記録帳に残しています。</p>}
        {sp.work === "empty" && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">ひとことでも書いてから送ってください。</p>}
        {todayEntry && !editing ? (
          <div className="space-y-2">
            <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm">{todayEntry.body}</p>
            {todayEntry.reply ? (
              <p className="whitespace-pre-wrap rounded-lg bg-brand-50 p-3 text-sm text-brand-950">
                <span className="mb-1 block text-xs font-medium text-brand-800">{salon.supporterName}から</span>
                {todayEntry.reply}
              </p>
            ) : (
              <p className="text-xs text-gray-500">{salon.supporterName}が読んで、ひとこと返してくれます。</p>
            )}
            <Link href="/c?edit=1#work" className="text-xs text-brand-700 underline">
              書き直す
            </Link>
          </div>
        ) : (
          <form action={submitWork} className="space-y-5">
            <textarea name="body" rows={3} className="input" defaultValue={todayEntry?.body ?? ""} placeholder="思ったことを、そのまま書いてみてください" />
            <MoodSlider initial={todayEntry?.mood} />
            <button className="btn-primary h-12 w-full">書いた</button>
          </form>
        )}
      </section>

      <section className="card space-y-3 p-6">
        <h2 className="headline text-xl">わたしの変化</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-canvas p-4">
            <p className="text-xs text-gray-500">ワーク継続</p>
            <p className="headline text-4xl">
              {streak}
              <span className="text-sm font-normal">日</span>
            </p>
          </div>
          <div className="rounded-2xl bg-canvas p-4">
            <p className="text-xs text-gray-500">気持ちの波</p>
            <p className="text-lg font-bold">{moodTrend}</p>
            <MoodLine moods={recentMoods.map((w) => w.mood!).reverse()} className="mt-1 h-9 w-24" />
          </div>
        </div>
        {lastWithReply && lastWithReply.day !== today && (
          <p className="text-xs text-gray-600">
            {lastWithReply.day.slice(5).replace("-", "/")} に「{lastWithReply.body.slice(0, 30)}
            {lastWithReply.body.length > 30 ? "…" : ""}」と書いていました。
          </p>
        )}
        <Link href="/c/records?tab=all" className="text-xs text-brand-700 underline">
          記録帳を見る →
        </Link>
      </section>

      <section className="card space-y-3 p-6">
        <div className="flex items-center justify-between">
          <h2 className="headline text-xl">{salon.supporterName}に会える</h2>
          <Link href="/c/events" className="text-xs text-brand-700 underline">
            すべて見る →
          </Link>
        </div>
        {sp.event === "full" && <p className="text-xs text-amber-800">満席のため申し込めませんでした。</p>}
        {events.length === 0 ? (
          <p className="text-sm text-gray-500">いまは予定がありません。</p>
        ) : (
          <ul className="space-y-2">
            {events.map((e) => {
              const joined = e.entries.some((x) => x.clientId === me.id);
              const left = seatsLeft(e.capacity, e.entries.length);
              return (
                <li key={e.id} className="flex items-center justify-between gap-2 border-t border-gray-200 pt-3">
                  <div>
                    <p className="text-xs text-gray-500">{fmtEventDate(e.startsAt)}</p>
                    <p className="text-sm font-medium">{e.title}</p>
                  </div>
                  {joined ? (
                    <span className="badge bg-brand-100 text-brand-800">申込済み</span>
                  ) : left === 0 ? (
                    <span className="badge bg-gray-100 text-gray-600">満席</span>
                  ) : (
                    <form action={joinEvent}>
                      <input type="hidden" name="eventId" value={e.id} />
                      <input type="hidden" name="back" value="/c" />
                      <button className="btn-secondary shrink-0">参加する</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {!me.diagnosis && (
        <Link href="/c/start" className="block text-center text-sm text-brand-700 underline">
          かんたん悩み診断に答える
        </Link>
      )}
    </div>
  );
}

function moodSummary(moods: number[]): string {
  if (moods.length === 0) return "まだ記録なし";
  if (moods.length < 3) return MOODS.find((m) => m.value === moods[0])?.label ?? "—";
  const half = Math.floor(moods.length / 2);
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const recent = avg(moods.slice(0, half)); // 新しい順
  const older = avg(moods.slice(half));
  if (recent - older >= 0.5) return "落ち着いてきた";
  if (older - recent >= 0.5) return "ゆれている";
  return "安定している";
}
