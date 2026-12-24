import Link from "next/link";
import type { HoldReason } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtDate, levelLabel, reasonColor, reasonLabel } from "@/lib/labels";
import { serverTranscription } from "@/lib/transcribe";
import { MOODS } from "@/lib/platform";
import { Icon } from "@/components/Icons";
import { MoodLine } from "@/components/MoodLine";
import { ReplyTabs } from "@/components/ReplyTabs";
import { WaitingCard } from "@/components/WaitingCard";
import { agoLabel } from "@/lib/time";
import { supporterNav } from "@/lib/supporterNav";
import { ResolveForm } from "./ResolveForm";

/** 相談がこれより多いときだけ、理由でしぼりこむボタンを出す */
const FILTER_FROM = 8;
const FILTERS: (HoldReason | "ALL")[] = ["ALL", "CAUTION", "DIRECT", "NEW_BELIEF", "REVIEW", "NONE"];

export default async function QueuePage({ searchParams }: PageProps<"/s/queue">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const filter = (typeof sp.reason === "string" ? sp.reason : "ALL") as HoldReason | "ALL";
  const selectedId = typeof sp.id === "string" ? sp.id : null;

  const [salon, items, nav] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.holdItem.findMany({
      where: { salonId: me.salonId, status: "PENDING", ...(filter !== "ALL" ? { reason: filter } : {}) },
      include: { client: true, message: true },
      orderBy: [{ reason: "asc" }, { createdAt: "asc" }], // 要注意が先（HoldReason の並び順）
    }),
    supporterNav(me.salonId),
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

  const moods = selected
    ? (
        await prisma.workEntry.findMany({
          where: { clientId: selected.clientId, mood: { not: null } },
          select: { mood: true },
          orderBy: { createdAt: "desc" },
          take: 7,
        })
      )
        .map((w) => w.mood!)
        .reverse()
    : [];
  const mood = MOODS.find((m) => m.value === moods[moods.length - 1])?.label;
  const position = selected ? items.findIndex((h) => h.id === selected.id) + 1 : 0;
  const listHref = filter === "ALL" ? "/s/queue" : `/s/queue?reason=${filter}`;

  // スマホでは、一覧と1件の画面を分ける（PCでは横に並べる）
  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <div className={`space-y-4 ${selectedId ? "hidden lg:block" : ""}`}>
        <ReplyTabs on="queue" pending={nav.pending} works={nav.works} />
        {sp.done && <p className="rounded-lg bg-brand-50 p-3 text-sm font-bold text-brand-800">送信しました。</p>}
        {(filter !== "ALL" || nav.pending >= FILTER_FROM) && (
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <Link
                key={f}
                href={f === "ALL" ? "/s/queue" : `/s/queue?reason=${f}`}
                className={`rounded-full border px-3 py-2 text-xs font-bold ${filter === f ? "border-fill bg-fill text-on-fill" : "border-gray-300 bg-white"}`}
              >
                {f === "ALL" ? "すべて" : reasonLabel[f]}
              </Link>
            ))}
          </div>
        )}
        {items.length === 0 && <p className="card text-sm text-gray-600">いま、待っている人はいません。</p>}
        <ul className="space-y-2.5">
          {items.map((h) => (
            <li key={h.id}>
              <WaitingCard
                href={`/s/queue?id=${h.id}${filter !== "ALL" ? `&reason=${filter}` : ""}`}
                name={h.client.name}
                body={h.message.body}
                reason={h.reason}
                ago={agoLabel(h.createdAt)}
                selected={selected?.id === h.id}
              />
            </li>
          ))}
        </ul>
        <p className="text-xs leading-relaxed text-gray-600">
          {salon.phase1HoldAll
            ? "いまは全件を確認する期間です。分身の下書きをすべてここで確認してから送ります。"
            : "分身が判断を保留したものだけが届きます。"}
          直した内容は、次から分身の返信に反映されます。
        </p>
      </div>

      {selected && (
        <section className={`space-y-5 lg:rounded-2xl lg:border lg:border-gray-200 lg:p-8 ${selectedId ? "" : "hidden lg:block"}`}>
          <div className="flex items-center justify-between lg:hidden">
            <Link href={listHref} className="flex items-center gap-1 font-bold">
              <Icon name="back" />
              一覧
            </Link>
            {position > 0 && (
              <span className="text-sm font-bold text-gray-600">
                {position}件目 / {items.length}件
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
              {selected.client.name.slice(0, 1)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{selected.client.name}さん</p>
              <p className="text-xs text-gray-600">
                {fmtDate(selected.message.createdAt)}
                {mood && `・さいきんの気持ち：${mood}`}
              </p>
            </div>
            <MoodLine moods={moods} className="h-10 w-24" />
          </div>
          <Link href={`/s/clients/${selected.clientId}`} className="inline-block text-sm font-bold underline">
            カルテを見る
          </Link>

          {selected.danger && (
            <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
              危険な兆候があります。相談者には専門窓口の案内をすでに表示し、運営にも通知しました。
            </p>
          )}

          <p
            className={`phrase whitespace-pre-wrap break-words font-bold leading-relaxed ${selected.message.body.length <= 60 ? "text-2xl leading-relaxed" : "text-base"}`}
          >
            「{selected.message.body}」
          </p>

          <div className="rounded-xl border border-brand-100 bg-brand-50 p-5">
            <p className="mb-2 text-xs font-bold text-brand-700">
              分身の下書き（{selected.status === "PENDING" ? "まだ送っていません" : "対応済み"}）
              {selected.aiMode !== "claude" && <span className="ml-1 text-amber-700">仮のAI</span>}
            </p>
            <p className="whitespace-pre-wrap text-[15px] leading-loose">{selected.draft || "下書きはありません。先生の言葉で返してください。"}</p>
            <p className="mt-3 border-t border-brand-100 pt-3 text-xs text-gray-600">
              使った考え方：{selected.beliefsUsed.length ? selected.beliefsUsed.join("、") : "なし（登録がない話題）"}
            </p>
          </div>

          <details className="text-sm text-gray-700">
            <summary className="cursor-pointer font-bold">
              分身の判断
              <span className={`badge ml-2 ${reasonColor[selected.reason]}`}>{reasonLabel[selected.reason]}</span>
            </summary>
            <div className="mt-2 space-y-1 rounded-lg bg-gray-50 p-3">
              <p>話題：{selected.topic}</p>
              <p>行動の重さ：{levelLabel[selected.level]}</p>
              <p>根拠：{selected.rationale}</p>
              {salon.phase1HoldAll && selected.aiReason === "NONE" && (
                <p>分身だけなら、そのまま送っていた相談です（フェーズ1のため確認に回っています）。</p>
              )}
            </div>
          </details>

          {history.length > 0 && (
            <details className="text-sm text-gray-700">
              <summary className="cursor-pointer font-bold">直前のやりとり</summary>
              <div className="mt-2 space-y-1 rounded-lg bg-gray-50 p-3">
                {history.reverse().map((m) => (
                  <p key={m.id} className="line-clamp-3">
                    {m.sender === "CLIENT" ? "相談者" : m.sender === "SYSTEM" ? "案内" : "先生"}：{m.body}
                  </p>
                ))}
              </div>
            </details>
          )}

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
            <p className="text-sm text-gray-500">この相談は対応済みです。</p>
          )}
        </section>
      )}
    </div>
  );
}
