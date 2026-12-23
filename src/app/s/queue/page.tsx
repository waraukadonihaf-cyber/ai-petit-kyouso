import Link from "next/link";
import type { HoldReason } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtDate, levelLabel, reasonColor, reasonLabel } from "@/lib/labels";
import { serverTranscription } from "@/lib/transcribe";
import { ResolveForm } from "./ResolveForm";

const FILTERS: (HoldReason | "ALL")[] = ["ALL", "CAUTION", "DIRECT", "NEW_BELIEF", "REVIEW", "NONE"];

export default async function QueuePage({ searchParams }: PageProps<"/s/queue">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const filter = (typeof sp.reason === "string" ? sp.reason : "ALL") as HoldReason | "ALL";
  const selectedId = typeof sp.id === "string" ? sp.id : null;

  const [salon, items] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.holdItem.findMany({
      where: { salonId: me.salonId, status: "PENDING", ...(filter !== "ALL" ? { reason: filter } : {}) },
      include: { client: true, message: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const selected = selectedId
    ? await prisma.holdItem.findFirst({
        where: { id: selectedId, salonId: me.salonId },
        include: { client: true, message: true },
      })
    : items[0] ?? null;

  const history = selected
    ? await prisma.message.findMany({
        where: { clientId: selected.clientId, createdAt: { lt: selected.message.createdAt } },
        orderBy: { createdAt: "desc" },
        take: 4,
      })
    : [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">確認待ち</h1>
        <p className="text-sm text-stone-600">
          {salon.phase1HoldAll
            ? "いまは全件を確認する期間です。分身の下書きをすべてここで確認してから送ります。"
            : "分身が判断を保留したものだけが届きます。"}
          直した内容は、次から分身の返信に反映されます。
        </p>
        {sp.done && <p className="mt-2 text-sm text-teal-700">送信しました。</p>}
      </div>

      <div className="flex flex-wrap gap-1">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "ALL" ? "/s/queue" : `/s/queue?reason=${f}`}
            className={`rounded-full border px-3 py-1 text-xs ${filter === f ? "border-teal-700 bg-teal-700 text-white" : "border-stone-300 bg-white"}`}
          >
            {f === "ALL" ? "すべて" : reasonLabel[f]}
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <ul className="space-y-2">
          {items.length === 0 && <li className="text-sm text-stone-500">確認待ちはありません。</li>}
          {items.map((h) => (
            <li key={h.id}>
              <Link
                href={`/s/queue?id=${h.id}${filter !== "ALL" ? `&reason=${filter}` : ""}`}
                className={`block rounded-lg border p-3 text-sm ${selected?.id === h.id ? "border-teal-600 bg-teal-50" : "border-stone-200 bg-white hover:bg-stone-50"}`}
              >
                <span className={`badge ${reasonColor[h.reason]}`}>{reasonLabel[h.reason]}</span>
                <p className="mt-1 font-medium">{h.client.name}さん</p>
                <p className="line-clamp-1 text-stone-600">{h.topic}</p>
              </Link>
            </li>
          ))}
        </ul>

        {selected && (
          <section className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">
                {selected.client.name}さん：{selected.topic}
              </h2>
              <Link href={`/s/clients/${selected.clientId}`} className="text-sm text-teal-700 underline">
                カルテを開く →
              </Link>
            </div>

            <div className="rounded-lg bg-stone-50 p-3 text-sm">
              <p>
                <span className={`badge ${reasonColor[selected.reason]}`}>{reasonLabel[selected.reason]}</span>
                <span className="ml-2 text-stone-600">行動の重さ：{levelLabel[selected.level]}</span>
              </p>
              {salon.phase1HoldAll && selected.aiReason === "NONE" && (
                <p className="mt-1 text-stone-600">分身だけなら、そのまま送っていた相談です（フェーズ1のため確認に回っています）。</p>
              )}
              <p className="mt-1 text-stone-600">根拠：{selected.rationale}</p>
            </div>

            {selected.danger && (
              <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                危険な兆候があります。相談者には専門窓口の案内をすでに表示し、運営にも通知しました。
              </p>
            )}

            {history.length > 0 && (
              <div className="space-y-1 text-xs text-stone-500">
                <p>直前のやりとり</p>
                {history.reverse().map((m) => (
                  <p key={m.id} className="line-clamp-2">
                    {m.sender === "CLIENT" ? "相談者" : m.sender === "SYSTEM" ? "案内" : "先生"}：{m.body}
                  </p>
                ))}
              </div>
            )}

            <div>
              <p className="label">
                {selected.client.name}さんからの相談（{fmtDate(selected.message.createdAt)}）
              </p>
              <p className="whitespace-pre-wrap rounded-lg border border-stone-200 p-3 text-sm">{selected.message.body}</p>
            </div>

            <div>
              <p className="label">分身の下書き {selected.aiMode !== "claude" && <span className="text-amber-700">（仮のAI）</span>}</p>
              <p className="whitespace-pre-wrap rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm">{selected.draft}</p>
              <p className="mt-1 text-xs text-stone-500">
                使った考え方：{selected.beliefsUsed.length ? selected.beliefsUsed.join("、") : "なし（登録がない話題）"}
              </p>
            </div>

            {selected.status === "PENDING" ? (
              <ResolveForm
                key={selected.id}
                holdItemId={selected.id}
                draft={selected.draft}
                inviteText={salon.sessionInviteText}
                noDraft={!selected.draft}
                clientId={selected.clientId}
                serverTranscription={serverTranscription()}
              />
            ) : (
              <p className="text-sm text-stone-500">この相談は対応済みです。</p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
