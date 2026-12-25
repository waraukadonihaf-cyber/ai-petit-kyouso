import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { attachableIdeas, withCards } from "@/lib/ideaData";
import { byPerson, lookOf, statusWords, waitWords } from "@/lib/clientBoard";
import { clientStatus } from "@/lib/clientStatus";
import { DRAFTING, DRAFT_MAX_MS } from "@/lib/consult";
import { lastSessionPlace } from "@/lib/eventData";
import { beliefChoices } from "@/lib/helperDraft";
import { serverTranscription } from "@/lib/transcribe";
import { now } from "@/lib/time";
import { CareNote } from "@/components/CareNote";
import { Icon } from "@/components/Icons";
import { TalkBubble } from "@/components/TalkBubble";
import { ToneFace } from "@/components/ToneFace";
import { Composer } from "./Composer";
import { ScrollToEnd } from "./ScrollToEnd";

/** やりとりは、まずこの数だけ出す */
const RECENT = 10;

/** 先生が相談者と話す画面。読む・書く・送るはここだけで、下書きは補助の画面（Helper）で作る */
export async function ChatRoom({
  salonId,
  clientId,
  base,
  showAll = false,
  startWithVoice = false,
}: {
  salonId: string;
  clientId: string;
  /** この画面のアドレス */
  base: string;
  showAll?: boolean;
  startWithVoice?: boolean;
}) {
  const [client, salon, lastWrote, lastTalk, others] = await Promise.all([
    prisma.user.findFirst({
      where: { id: clientId, salonId, role: "CLIENT" },
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          include: { voice: { select: { durationSec: true } } },
          ...(showAll ? {} : { take: RECENT + 1 }),
        },
        holdItems: { where: { status: "PENDING" }, orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.salon.findUniqueOrThrow({ where: { id: salonId } }),
    prisma.message.findFirst({ where: { clientId, sender: "CLIENT" }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    prisma.message.findFirst({ where: { clientId, sender: { not: "SYSTEM" } }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    prisma.holdItem.count({ where: { salonId, status: "PENDING", clientId: { not: clientId } } }),
  ]);
  if (!client) notFound();

  const pending = client.holdItems;
  const latest = pending.at(-1);
  const waiting = byPerson(pending)[0];
  const status = clientStatus(client, pending, lastTalk);
  const more = !showAll && client.messages.length > RECENT;
  const shown = (more ? client.messages.slice(0, RECENT) : client.messages).slice().reverse();
  const [talk, ideas, beliefs, sessionPlace] = await Promise.all([withCards(salonId, shown), attachableIdeas(salonId), beliefChoices(salonId), lastSessionPlace(salonId)]);
  const drafting = latest?.aiMode === DRAFTING && now() - latest.createdAt.getTime() < DRAFT_MAX_MS;

  return (
    <section className="space-y-3.5">
      <div className="flex items-center gap-3 border-b border-gray-200 pb-3.5">
        <Link href="/s/clients" aria-label="一覧にもどる" className="-m-2 p-2 lg:hidden">
          <Icon name="back" />
        </Link>
        <ToneFace name={client.name} tone={lookOf(status).tone} size="sm" />
        <div className="min-w-0 flex-1">
          <h1 className="break-words font-bold">{client.name}さん</h1>
          <p className="text-xs text-gray-600">
            {waiting
              ? waitWords(waiting.reason, waiting.createdAt) + (waiting.count > 1 ? `・${waiting.count}通` : "")
              : statusWords({ status, waitingSince: null, lastWroteAt: lastWrote?.createdAt ?? null, lastTalkAt: lastTalk?.createdAt ?? null, createdAt: client.createdAt })}
          </p>
        </div>
        <Link href={`/s/clients/${client.id}?tab=about`} className="shrink-0 p-1 text-sm font-bold text-brand-700">
          メモ・本人のこと
        </Link>
      </div>

      {pending.some((h) => h.danger) && (
        <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
          危険な兆候があります。相談者には専門窓口の案内をすでに表示し、運営にも通知しました。
        </p>
      )}
      <CareNote caution={client.caution} worsenedBefore={client.worsenedBefore} />

      {more && (
        <Link href={`${base}?all=1`} scroll={false} className="block py-1 text-center text-xs text-gray-600 underline">
          前のやりとりを見る
        </Link>
      )}
      {talk.length === 0 && <p className="py-4 text-center text-sm text-gray-600">まだやりとりはありません。</p>}
      {talk.map((m) => (
        <TalkBubble key={m.id} message={m} />
      ))}

      <Composer
        key={client.id}
        clientId={client.id}
        name={client.name}
        holdIds={pending.map((h) => h.id)}
        ready={
          latest?.draft
            ? {
                id: "",
                text: latest.draft,
                added: latest.beliefsUsed,
                fit: latest.beliefsFit,
                level: latest.level,
                rationale: latest.rationale,
                heavy: latest.reason === "CAUTION" || latest.level >= 3,
                mode: latest.aiMode === "keyword" ? "mock" : latest.aiMode,
              }
            : null
        }
        drafting={drafting}
        beliefs={beliefs}
        sessionPlace={sessionPlace}
        inviteText={salon.sessionInviteText}
        ideas={ideas}
        startWithVoice={startWithVoice}
        serverTranscription={serverTranscription()}
        listHref={others > 0 ? "/s/clients?g=wait" : ""}
      />
      {!showAll && <ScrollToEnd lastId={talk.at(-1)?.id ?? ""} />}
    </section>
  );
}
