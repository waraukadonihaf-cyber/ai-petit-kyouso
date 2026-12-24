import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { choiceLabel, fmtDate, reasonColor, reasonLabel } from "@/lib/labels";
import { DAY_MS, daysAgo, now } from "@/lib/time";
import { VOICE_ONLY_TEXT } from "@/lib/voice";
import { serverTranscription } from "@/lib/transcribe";
import { VoicePlayer } from "@/components/VoicePlayer";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { addNote, saveProfile, sendDirect } from "../actions";
import { MOODS, fmtEventDate } from "@/lib/platform";
import { reissueClientLink } from "../../invites/actions";
import { LinkForm } from "@/components/LinkForm";

export default async function ClientCard({ params }: PageProps<"/s/clients/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const client = await prisma.user.findFirst({
    where: { id, salonId: me.salonId, role: "CLIENT" },
    include: {
      messages: { orderBy: { createdAt: "asc" }, include: { voice: { select: { durationSec: true } } } },
      notesAbout: { orderBy: { createdAt: "desc" }, include: { author: true } },
      holdItems: { orderBy: { createdAt: "desc" }, take: 20, include: { approvalLog: true } },
      workEntries: { orderBy: { createdAt: "desc" }, take: 30 },
      eventEntries: { include: { event: true }, orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!client) notFound();

  const since = daysAgo(14).getTime();
  const recent = client.holdItems.filter((h) => h.createdAt.getTime() > since);
  const byAi = recent.filter((h) => h.approvalLog?.choice === "SEND_AS_IS").length;
  const diagnosis = (client.diagnosis ?? null) as Record<string, string> | null;
  const joinedDays = Math.floor((now() - client.createdAt.getTime()) / DAY_MS);

  return (
    <div className="space-y-4">
      <Link href="/s/clients" className="text-sm text-brand-700 underline">
        ← 相談者一覧
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{client.name}さん</h1>
        <p className="text-sm text-gray-600">
          加入 {joinedDays}日目・{fmtDate(client.createdAt)} に登録
        </p>
      </div>

      <details className="card text-sm">
        <summary className="cursor-pointer font-medium">ログインリンクを出し直す（パスワードを忘れたとき）</summary>
        <div className="mt-3">
          <LinkForm action={reissueClientLink} submitLabel="ログインリンクを出し直す">
            <input type="hidden" name="clientId" value={client.id} />
          </LinkForm>
        </div>
      </details>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="font-bold">いまの状況</h2>
          <form action={saveProfile} className="space-y-2">
            <input type="hidden" name="clientId" value={client.id} />
            <div>
              <label className="label">悩み</label>
              <textarea name="concern" rows={2} defaultValue={client.concern} className="input" />
            </div>
            <div>
              <label className="label">本人が決めた目標</label>
              <textarea name="goal" rows={2} defaultValue={client.goal} className="input" />
            </div>
            <div>
              <label className="label">気をつけること</label>
              <textarea name="caution" rows={2} defaultValue={client.caution} className="input" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="worsenedBefore" defaultChecked={client.worsenedBefore} />
              悪化した過去がある（行動を後押しする返信は必ず確認に回します）
            </label>
            <button className="btn-secondary">保存</button>
          </form>
          {diagnosis && (
            <div className="rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
              <p className="mb-1 font-medium">悩み診断の答え</p>
              {Object.entries(diagnosis).map(([k, v]) => (
                <p key={k}>
                  {k}：{v}
                </p>
              ))}
            </div>
          )}
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold">直近2週間</h2>
          <p className="text-sm">
            相談 {recent.length}回、うち分身の下書きをそのまま送った {byAi}回。
          </p>
          <ul className="space-y-1 text-sm">
            {recent.slice(0, 8).map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-2">
                <span className="w-20 text-xs text-gray-500">{fmtDate(h.createdAt)}</span>
                <span className={`badge ${reasonColor[h.reason]}`}>{reasonLabel[h.reason]}</span>
                <span>{h.topic}</span>
                <span className="text-xs text-gray-500">
                  {h.approvalLog ? choiceLabel[h.approvalLog.choice] : h.status === "PENDING" ? "確認待ち" : ""}
                </span>
              </li>
            ))}
          </ul>

          <h2 className="pt-2 font-bold">あなたのメモ（相談者には見えません）</h2>
          <form action={addNote} className="flex gap-2">
            <input type="hidden" name="clientId" value={client.id} />
            <input name="body" className="input" placeholder="気づいたことを書く" />
            <button className="btn-secondary shrink-0">残す</button>
          </form>
          <ul className="space-y-1 text-sm">
            {client.notesAbout.map((n) => (
              <li key={n.id}>
                <span className="text-xs text-gray-500">{fmtDate(n.createdAt)}</span> {n.body}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-2">
          <h2 className="font-bold">ワークの回答</h2>
          {client.workEntries.length === 0 ? (
            <p className="text-sm text-gray-500">まだありません。</p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto text-sm">
              {client.workEntries.map((w) => (
                <li key={w.id} className="border-b border-gray-100 pb-2">
                  <p className="text-xs text-gray-500">
                    {w.day}
                    {w.mood && `・気持ち：${MOODS.find((m) => m.value === w.mood)?.label}`}
                  </p>
                  <p className="whitespace-pre-wrap">{w.body}</p>
                  {w.reply && <p className="mt-1 text-xs text-brand-800">あなた：{w.reply}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card space-y-2">
          <h2 className="font-bold">セッション・イベント</h2>
          {client.eventEntries.length === 0 ? (
            <p className="text-sm text-gray-500">まだ申し込みはありません。</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {client.eventEntries
                .filter((x) => !x.event.cancelledAt)
                .map((x) => (
                  <li key={x.id}>
                    {fmtEventDate(x.event.startsAt)}　{x.event.title}
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card space-y-3">
        <h2 className="font-bold">やりとり</h2>
        <div className="max-h-[480px] space-y-2 overflow-y-auto">
          {client.messages.map((m) => (
            <div key={m.id} className={`flex ${m.sender === "CLIENT" ? "justify-start" : "justify-end"}`}>
              <div
                className={`max-w-[80%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm ${
                  m.sender === "CLIENT" ? "bg-gray-100" : m.sender === "SYSTEM" ? "bg-red-50 text-red-900" : "bg-brand-50"
                }`}
              >
                {m.voice && <VoicePlayer messageId={m.id} durationSec={m.voice.durationSec} hasText={m.body !== VOICE_ONLY_TEXT} />}
                {!(m.voice && m.body === VOICE_ONLY_TEXT) && m.body}
                <p className="mt-1 text-[10px] text-gray-500">
                  {m.sender === "CLIENT" ? "相談者" : m.sender === "SYSTEM" ? "自動の案内" : m.sender === "AI" ? "分身（自動）" : "先生"}・
                  {fmtDate(m.createdAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
        <form action={sendDirect} className="flex gap-2">
          <input type="hidden" name="clientId" value={client.id} />
          <textarea name="body" rows={2} className="input" placeholder="先生から直接メッセージを送る" />
          <button className="btn-primary shrink-0">送る</button>
        </form>
        <div id="voice" className="scroll-mt-4">
          <VoiceRecorder clientId={client.id} serverTranscription={serverTranscription()} />
        </div>
      </section>
    </div>
  );
}
