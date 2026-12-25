import Link from "next/link";
import type { HoldReason } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { DRAFTING, DRAFT_MAX_MS } from "@/lib/consult";
import { replyOrder, toneOf, waitWords } from "@/lib/clientBoard";
import { attachableIdeas, withCards } from "@/lib/ideaData";
import { levelLabel, reasonColor, reasonLabel } from "@/lib/labels";
import { serverTranscription } from "@/lib/transcribe";
import { MOODS } from "@/lib/platform";
import { now } from "@/lib/time";
import { supporterNav } from "@/lib/supporterNav";
import { Icon } from "@/components/Icons";
import { ReplyTabs } from "@/components/ReplyTabs";
import { TalkBubble } from "@/components/TalkBubble";
import { ToneFace } from "@/components/ToneFace";
import { WaitingCard } from "@/components/WaitingCard";
import { ResolveForm } from "./ResolveForm";

/** 相談がこれより多いときだけ、理由でしぼりこむボタンを出す */
const FILTER_FROM = 8;
const FILTERS: (HoldReason | "ALL")[] = ["ALL", "CAUTION", "DIRECT", "NEW_BELIEF", "REVIEW", "NONE"];

export default async function QueuePage({ searchParams }: PageProps<"/s/queue">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const filter = FILTERS.find((f) => f === sp.reason) ?? "ALL";
  const selectedId = typeof sp.id === "string" ? sp.id : null;

  const [salon, found, nav] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.holdItem.findMany({
      where: { salonId: me.salonId, status: "PENDING", ...(filter !== "ALL" ? { reason: filter } : {}) },
      include: { client: true, message: true },
    }),
    supporterNav(me.salonId),
  ]);
  const { urgent, rest } = replyOrder(found);
  const items = [...urgent, ...rest];

  const selected = selectedId
    ? await prisma.holdItem.findFirst({
        where: { id: selectedId, salonId: me.salonId },
        include: { client: true, message: true },
      })
    : (items[0] ?? null);

  const [before, lastMood] = selected
    ? await Promise.all([
        prisma.message.findMany({
          where: { clientId: selected.clientId, createdAt: { lt: selected.message.createdAt } },
          include: { voice: { select: { durationSec: true } } },
          orderBy: { createdAt: "desc" },
          take: 2,
        }),
        prisma.workEntry.findFirst({
          where: { clientId: selected.clientId, mood: { not: null } },
          select: { mood: true },
          orderBy: { createdAt: "desc" },
        }),
      ])
    : [[], null];
  const [talk, ideas] = selected ? await Promise.all([withCards(me.salonId, before.reverse()), attachableIdeas(me.salonId)]) : [[], []];
  const mood = MOODS.find((m) => m.value === lastMood?.mood)?.label;
  const listHref = filter === "ALL" ? "/s/queue" : `/s/queue?reason=${filter}`;
  const care = selected && [selected.client.caution, selected.client.worsenedBefore && "悪化した過去があります"].filter(Boolean).join("・");

  // スマホでは、一覧と1件の画面を分ける（PCでは横に並べる）
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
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
        {[
          { heading: "先に返す", list: urgent },
          { heading: "長く待っている順", list: rest },
        ]
          .filter((g) => g.list.length > 0)
          .map((g) => (
            <section key={g.heading}>
              <h2 className="mb-2 font-bold">{g.heading}</h2>
              <ul className="space-y-2.5">
                {g.list.map((h) => (
                  <li key={h.id}>
                    <WaitingCard
                      href={`/s/queue?id=${h.id}${filter !== "ALL" ? `&reason=${filter}` : ""}`}
                      name={h.client.name}
                      body={h.message.body}
                      reason={h.reason}
                      since={h.createdAt}
                      selected={selected?.id === h.id}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        <p className="text-xs leading-relaxed text-gray-600">
          {salon.phase1HoldAll
            ? "いまは全件を確認する期間です。分身の下書きをすべてここで確認してから送ります。"
            : "分身が判断を保留したものだけが届きます。"}
          直した内容は、次から分身の返信に反映されます。
        </p>
      </div>

      {selected && (
        <section className={`space-y-3.5 lg:self-start lg:rounded-2xl lg:border lg:border-gray-200 lg:p-6 ${selectedId ? "" : "hidden lg:block"}`}>
          <div className="flex items-center gap-3">
            <Link href={listHref} aria-label="一覧にもどる" className="-m-2 p-2 lg:hidden">
              <Icon name="back" />
            </Link>
            <ToneFace name={selected.client.name} tone={toneOf(selected.reason)} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="break-words font-bold">{selected.client.name}さん</p>
              <p className="text-xs text-gray-600">
                {[selected.status === "PENDING" && waitWords(selected.reason, selected.createdAt), mood && `気持ち：${mood}`].filter(Boolean).join("・")}
              </p>
            </div>
            <Link href={`/s/clients/${selected.clientId}?tab=about`} className="shrink-0 p-1 text-sm font-bold text-brand-700 underline">
              くわしく
            </Link>
          </div>

          {selected.danger && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              危険な兆候があります。相談者には専門窓口の案内をすでに表示し、運営にも通知しました。
            </p>
          )}
          {care && (
            <p className="whitespace-pre-wrap break-words rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
              <span className="mr-2 font-bold">気をつけること</span>
              {care}
            </p>
          )}

          {before.length > 0 && (
            <Link href={`/s/clients/${selected.clientId}`} className="block py-1 text-center text-xs text-gray-600 underline">
              前のやりとりを見る
            </Link>
          )}
          {talk.map((m) => (
            <TalkBubble key={m.id} message={m} />
          ))}
          <TalkBubble message={selected.message} big={selected.message.body.length <= 120} />

          {selected.status === "PENDING" ? (
            <ResolveForm
              key={selected.id}
              holdItemId={selected.id}
              draft={selected.draft}
              inviteText={salon.sessionInviteText}
              clientId={selected.clientId}
              ideas={ideas}
              mockAi={selected.aiMode !== "claude"}
              drafting={selected.aiMode === DRAFTING && now() - selected.createdAt.getTime() < DRAFT_MAX_MS}
              serverTranscription={serverTranscription()}
            >
              <details className="ml-6 text-xs text-gray-600">
                <summary className="cursor-pointer">
                  分身の判断
                  <span className={`badge ml-2 ${reasonColor[selected.reason]}`}>{reasonLabel[selected.reason]}</span>
                </summary>
                <div className="mt-2 space-y-1 rounded-lg bg-gray-50 p-3">
                  <p>使った考え方：{selected.beliefsUsed.length ? selected.beliefsUsed.join("、") : "なし（登録がない話題）"}</p>
                  {selected.topic && <p>話題：{selected.topic}</p>}
                  <p>行動の重さ：{levelLabel[selected.level]}</p>
                  <p>根拠：{selected.rationale}</p>
                  {salon.phase1HoldAll && selected.aiReason === "NONE" && (
                    <p>分身だけなら、そのまま送っていた相談です（フェーズ1のため確認に回っています）。</p>
                  )}
                </div>
              </details>
            </ResolveForm>
          ) : (
            <p className="rounded-xl bg-gray-50 p-3.5 text-sm text-gray-600">
              この相談は対応済みです。
              <Link href={`/s/clients/${selected.clientId}`} className="ml-1 underline">
                やりとりを見る
              </Link>
            </p>
          )}
        </section>
      )}
    </div>
  );
}
