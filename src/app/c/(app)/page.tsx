import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { DEFAULT_WORD, DEFAULT_WORK, MOODS, fmtEventDate, jstDay, seatsLeft, workStreak } from "@/lib/platform";
import { daysAgo } from "@/lib/time";
import { Icon } from "@/components/Icons";
import { MoodLine } from "@/components/MoodLine";
import { SalonFace } from "@/components/SalonFace";
import { joinEvent, submitWork } from "../actions";

export default async function ClientHome({ searchParams }: PageProps<"/c">) {
  const me = await requireSalonUser("CLIENT");
  const sp = await searchParams;
  const today = jstDay(new Date());
  const [salon, pending, lastReply, works, events] = await Promise.all([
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
    <div className="space-y-5">
      <h1 className="phrase font-serif text-3xl font-black leading-snug">おかえりなさい、{me.name}さん</h1>

      <section className={`relative overflow-hidden rounded-3xl bg-night-glow text-white ${salon.photo ? "pt-56" : "pt-8"}`}>
        {salon.photo && (
          <>
            <SalonFace salon={salon} className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
          </>
        )}
        <div className="relative p-6 pt-0">
          <p className="text-xs font-bold text-brand-400">今日のことば</p>
          <p className="phrase mt-2 font-serif text-2xl font-black leading-relaxed">{salon.dailyWord || DEFAULT_WORD}</p>
          <p className="mt-2 text-xs text-white/80">{salon.supporterName}</p>
        </div>
      </section>

      <Link href="/c/chat" className="btn-primary h-14 w-full text-base">
        <Icon name="chat" />
        今日の気持ちを話す
      </Link>

      {pending > 0 ? (
        <p className="rounded-lg bg-brand-100 p-3 text-sm text-brand-950">{salon.supporterName}が、あなたの相談を確認中です。</p>
      ) : (
        lastReply && (
          <Link href="/c/chat" className="block rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
            {salon.supporterName}から返信が届いています →
          </Link>
        )
      )}

      <section className="card space-y-3 p-5" id="work">
        <div>
          <h2 className="font-serif text-xl font-black">今日のワーク（3分）</h2>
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
          <form action={submitWork} className="space-y-2">
            <textarea name="body" rows={3} className="input" defaultValue={todayEntry?.body ?? ""} placeholder="思ったことを、そのまま書いてみてください" />
            <fieldset>
              <legend className="label">いまの気持ち</legend>
              <div className="flex flex-wrap gap-1">
                {MOODS.map((m) => (
                  <label key={m.value} className="cursor-pointer">
                    <input type="radio" name="mood" value={m.value} defaultChecked={todayEntry?.mood === m.value} className="peer sr-only" />
                    <span className="badge border border-gray-300 bg-white px-3.5 py-1.5 text-gray-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600 peer-checked:border-fill peer-checked:bg-fill peer-checked:text-on-fill">
                      {m.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button className="btn-primary w-full">書いた</button>
          </form>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-serif text-xl font-black">わたしの変化</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-brand-50 p-4">
            <p className="text-xs text-gray-500">ワーク継続</p>
            <p className="text-4xl font-bold">
              {streak}
              <span className="text-sm font-normal">日</span>
            </p>
          </div>
          <div className="rounded-xl bg-brand-50 p-4">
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
        <Link href="/c/records" className="text-xs text-brand-700 underline">
          記録帳を見る →
        </Link>
      </section>

      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-black">{salon.supporterName}に会える</h2>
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
                <li key={e.id} className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 p-3">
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
