import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { chatStamp } from "@/lib/chatStamp";
import { choiceLabel, fmtDate, reasonColor, reasonLabel } from "@/lib/labels";
import { DAY_MS, daysAgo, now } from "@/lib/time";
import { lookOf } from "@/lib/clientBoard";
import { clientStatus } from "@/lib/clientStatus";
import { MOODS, fmtEventDate } from "@/lib/platform";
import { CareNote } from "@/components/CareNote";
import { ChatWatch } from "@/components/ChatWatch";
import { Icon } from "@/components/Icons";
import { LinkForm } from "@/components/LinkForm";
import { MoodLine } from "@/components/MoodLine";
import { ToneFace } from "@/components/ToneFace";
import { reissueClientLink } from "../../invites/actions";
import { WaitingList, filterOf } from "../../queue/WaitingList";
import { addNote, saveProfile } from "../actions";
import { ClientList } from "../ClientList";
import { ChatRoom } from "./ChatRoom";

/** チャットのほかに開ける、相談者の記録 */
const TABS = [
  { key: "about", label: "本人のこと" },
  { key: "work", label: "ワークと予定" },
];
/** PCで、左に出しておく一覧 */
const SIDE = "hidden lg:sticky lg:top-0 lg:-m-2 lg:block lg:max-h-dvh lg:self-start lg:overflow-y-auto lg:p-2";

export default async function ClientCard({ params, searchParams }: PageProps<"/s/clients/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "talk";
  const base = `/s/clients/${id}`;
  const fromQueue = sp.from === "queue";
  const filter = filterOf(sp.reason);

  if (tab === "talk") {
    const stamp = await chatStamp(me); // 中身より先に取る。あとから届いた分は、次の確認で出る
    const query = fromQueue ? `?from=queue${filter !== "ALL" ? `&reason=${filter}` : ""}` : "";
    return (
      <div className={`grid grid-cols-[minmax(0,1fr)] gap-8 ${fromQueue ? "lg:grid-cols-[360px_minmax(0,1fr)]" : "lg:grid-cols-[380px_minmax(0,1fr)]"}`}>
        <div className={SIDE}>{fromQueue ? <WaitingList salonId={me.salonId} filter={filter} selectedId={id} /> : <ClientList salonId={me.salonId} selectedId={id} />}</div>
        <div className="min-w-0 max-w-2xl">
          <ChatWatch stamp={stamp} />
          <ChatRoom
            key={sp.voice === "1" ? "voice" : "text"}
            salonId={me.salonId}
            clientId={id}
            base={`${base}${query}`}
            fromQueue={fromQueue}
            backHref={fromQueue ? `/s/queue${filter !== "ALL" ? `?reason=${filter}` : ""}` : "/s/clients"}
            showAll={sp.all === "1"}
            startWithVoice={sp.voice === "1"}
          />
        </div>
      </div>
    );
  }

  const client = await prisma.user.findFirst({
    where: { id, salonId: me.salonId, role: "CLIENT" },
    include: {
      notesAbout: { orderBy: { createdAt: "desc" } },
      holdItems: { orderBy: { createdAt: "desc" }, where: { OR: [{ status: "PENDING" }, { createdAt: { gt: daysAgo(14) } }] }, include: { approvalLog: true } },
      workEntries: { orderBy: { createdAt: "desc" }, take: 30 },
      eventEntries: { where: { event: { cancelledAt: null } }, include: { event: true }, orderBy: { event: { startsAt: "desc" } }, take: 20 },
    },
  });
  if (!client) notFound();
  const lastTalk = await prisma.message.findFirst({ where: { clientId: id, sender: { not: "SYSTEM" } }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });

  const status = clientStatus(
    client,
    client.holdItems.filter((h) => h.status === "PENDING"),
    lastTalk,
  );
  const { tone } = lookOf(status);
  const moods = client.workEntries.flatMap((w) => (w.mood ? [w.mood] : [])).slice(0, 7).reverse();
  const mood = moodLabel(moods[moods.length - 1]);
  const joinedDays = Math.floor((now() - client.createdAt.getTime()) / DAY_MS) + 1;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[380px_minmax(0,1fr)]">
      <div className={SIDE}>
        <ClientList salonId={me.salonId} selectedId={client.id} />
      </div>

      <div className="min-w-0 max-w-2xl space-y-3.5">
        <Link href={base} className="inline-flex items-center gap-1 text-sm font-bold">
          <Icon name="back" />
          チャットにもどる
        </Link>
        <div className="flex items-center gap-3.5 pl-1">
          <ToneFace name={client.name} tone={tone} size="lg" />
          <div className="min-w-0">
            <h1 className="break-words text-xl font-bold">{client.name}さん</h1>
            <p className="text-xs text-gray-600">はじめて{joinedDays}日目</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-gray-200 p-3 shadow-xs">
            <p className="text-xs text-gray-600">いまの気持ち</p>
            <div className="flex items-center justify-between gap-1">
              <p className="mt-1 font-bold">{mood ?? "まだ記録なし"}</p>
              <MoodLine moods={moods} className="h-8 w-16" />
            </div>
          </div>
          <div className="min-w-0 rounded-xl border border-gray-200 p-3 shadow-xs">
            <p className="text-xs text-gray-600">目標</p>
            <p className="mt-1 line-clamp-2 break-words font-bold">{client.goal || "まだありません"}</p>
          </div>
        </div>
        <CareNote caution={client.caution} worsenedBefore={client.worsenedBefore} />

        <nav className="grid grid-cols-2 border-b border-gray-200 text-center text-sm font-bold">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`${base}?tab=${t.key}`}
              scroll={false}
              aria-current={tab === t.key ? "page" : undefined}
              className={`-mb-px border-b-2 py-3 ${tab === t.key ? "border-fill text-brand-700" : "border-transparent text-gray-600"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        {tab === "work" && (
          <>
            <section className="card space-y-3">
              <h2 className="font-bold">ワークの回答</h2>
              {client.workEntries.length === 0 && <p className="text-sm text-gray-600">まだありません。</p>}
              {client.workEntries.map((w) => (
                <div key={w.id} className="border-t border-gray-100 pt-3 text-[15px]">
                  <p className="text-xs text-gray-600">
                    {w.day.slice(5).replace("-", "/")}
                    {w.mood && `・気持ち：${moodLabel(w.mood)}`}
                  </p>
                  <p className="whitespace-pre-wrap break-words">{w.body}</p>
                  {w.reply ? (
                    <p className="mt-1 text-sm text-brand-800">先生：{w.reply}</p>
                  ) : (
                    <Link href="/s/works" className="mt-1 inline-block text-sm font-bold text-brand-700 underline">
                      ひとこと返す
                    </Link>
                  )}
                </div>
              ))}
            </section>
            <section className="card space-y-2">
              <h2 className="font-bold">申し込んだ予定</h2>
              {client.eventEntries.length === 0 && <p className="text-sm text-gray-600">まだ申し込みはありません。</p>}
              {client.eventEntries.map((x) => (
                <p key={x.id} className="text-sm">
                  {fmtEventDate(x.event.startsAt)}　{x.event.title}
                </p>
              ))}
            </section>
          </>
        )}

        {tab === "about" && <About client={client} editing={sp.edit === "1"} base={base} recent={client.holdItems.filter((h) => h.createdAt > daysAgo(14))} />}
      </div>
    </div>
  );
}

const moodLabel = (v: number | null | undefined) => MOODS.find((m) => m.value === v)?.label;

type AboutClient = {
  id: string;
  name: string;
  concern: string;
  goal: string;
  caution: string;
  worsenedBefore: boolean;
  diagnosis: unknown;
  createdAt: Date;
  notesAbout: { id: string; body: string; createdAt: Date }[];
};
type RecentHold = { id: string; createdAt: Date; reason: keyof typeof reasonLabel; topic: string; status: string; approvalLog: { choice: keyof typeof choiceLabel } | null };

function About({ client, editing, base, recent }: { client: AboutClient; editing: boolean; base: string; recent: RecentHold[] }) {
  const diagnosis = (client.diagnosis ?? null) as Record<string, string> | null;
  const asIs = recent.filter((h) => h.approvalLog?.choice === "SEND_AS_IS").length;
  return (
    <>
      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">悩みと目標</h2>
          <Link href={editing ? `${base}?tab=about` : `${base}?tab=about&edit=1`} scroll={false} className="p-1 text-sm font-bold text-brand-700 underline">
            {editing ? "やめる" : "直す"}
          </Link>
        </div>
        {editing ? (
          <form action={saveProfile} className="space-y-3">
            <input type="hidden" name="clientId" value={client.id} />
            {(["concern", "goal", "caution"] as const).map((k) => (
              <div key={k}>
                <label className="label" htmlFor={k}>
                  {FIELD[k]}
                </label>
                <textarea id={k} name={k} rows={2} defaultValue={client[k]} className="input" />
              </div>
            ))}
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="worsenedBefore" defaultChecked={client.worsenedBefore} className="mt-1" />
              悪化した過去がある（行動を後押しする返信は、必ず先生の確認に回します）
            </label>
            <button className="btn-primary w-full">保存する</button>
          </form>
        ) : (
          (["concern", "goal", "caution"] as const).map((k) => (
            <div key={k}>
              <p className="text-xs text-gray-600">{FIELD[k]}</p>
              <p className="whitespace-pre-wrap break-words text-[15px]">{client[k] || "まだ書いていません"}</p>
            </div>
          ))
        )}
        {diagnosis && !editing && (
          <details className="border-t border-gray-100 pt-3 text-sm">
            <summary className="cursor-pointer font-bold">悩み診断の答え</summary>
            <div className="mt-2 space-y-1 text-gray-700">
              {Object.entries(diagnosis).map(([k, v]) => (
                <p key={k}>
                  {k}：{v}
                </p>
              ))}
            </div>
          </details>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="flex items-center justify-between gap-2 font-bold">
          メモ
          <span className="badge bg-gray-200 text-gray-700">先生だけのメモ</span>
        </h2>
        {client.notesAbout.map((n) => (
          <div key={n.id} className="text-[15px]">
            <p className="whitespace-pre-wrap break-words">{n.body}</p>
            <p className="text-xs text-gray-600">{fmtDate(n.createdAt)}</p>
          </div>
        ))}
        {/* 残したら入力欄を閉じて空にする（key が変わると作り直される） */}
        <details key={client.notesAbout.length}>
          <summary className="cursor-pointer list-none text-sm font-bold text-brand-700">＋ メモを足す</summary>
          <form action={addNote} className="mt-2 space-y-2">
            <input type="hidden" name="clientId" value={client.id} />
            <textarea name="body" rows={3} required aria-label="メモ" className="input" placeholder="気づいたことを書く（分身も、下書きの参考に読みます）" />
            <button className="btn-primary">残す</button>
          </form>
        </details>
      </section>

      <details className="card text-sm">
        <summary className="cursor-pointer font-bold">この2週間の相談（{recent.length}回）</summary>
        <div className="mt-3 space-y-2">
          <p>分身の下書きをそのまま送ったのは{asIs}回です。</p>
          {recent.slice(0, 8).map((h) => (
            <p key={h.id} className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-600">{fmtDate(h.createdAt)}</span>
              <span className={`badge ${reasonColor[h.reason]}`}>{reasonLabel[h.reason]}</span>
              {h.topic}
              <span className="text-xs text-gray-600">{h.approvalLog ? choiceLabel[h.approvalLog.choice] : h.status === "PENDING" ? "確認待ち" : ""}</span>
            </p>
          ))}
        </div>
      </details>

      <details className="card text-sm">
        <summary className="cursor-pointer font-bold">ログインリンクを出し直す（パスワードを忘れたとき）</summary>
        <div className="mt-3">
          <LinkForm action={reissueClientLink} submitLabel="ログインリンクを出し直す">
            <input type="hidden" name="clientId" value={client.id} />
          </LinkForm>
        </div>
      </details>
    </>
  );
}

const FIELD = { concern: "悩み", goal: "本人が決めた目標", caution: "気をつけること" };
