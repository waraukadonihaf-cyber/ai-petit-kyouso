import Link from "next/link";
import type { ReactNode } from "react";
import type { Message, Salon } from "@prisma/client";
import type { IdeaCard } from "@/lib/ideaData";
import { fmtTime, greeting, jstDay } from "@/lib/platform";
import { dayLabel } from "@/lib/talkText";
import { VOICE_ONLY_TEXT } from "@/lib/voice";
import { SalonFace } from "@/components/SalonFace";
import { VoicePlayer } from "@/components/VoicePlayer";
import { IdeaCardLink } from "./IdeaCardLink";
import { CHAT_HEAD_ID } from "./chatIds";
import { FirstUnreadKeeper, NewReplyLine } from "./NewReplyLine";


export type ChatMessage = Pick<Message, "id" | "sender" | "body" | "createdAt" | "aiAssisted"> & { voice: { durationSec: number } | null; card: IdeaCard | null };

type ChatSalon = Salon & { photo: { updatedAt: Date } | null };

/** 相談者の「相談」の画面（入力欄はのぞく）。相談者が開いて最初に見る画面。見出しは、さかのぼっている間も上に残す */
export function ChatView({
  base,
  salon,
  name,
  messages,
  pending,
  usual,
  firstUnread,
  top,
  older,
  headClass = "top-0",
}: {
  base: string;
  salon: ChatSalon;
  /** 相談者の名前 */
  name: string;
  messages: ChatMessage[];
  /** 返事を待っている相談がある */
  pending: boolean;
  /** 先生のいつもの返事の早さ（例：半日）。目安を出せないときは null */
  usual: string | null;
  /** まだ読んでいない、最初の返事 */
  firstUnread?: string;
  /** 見出しの下に置く、予定の1行 */
  top?: ReactNode;
  /** やりとりの上に置く、前の話を足す部品 */
  older?: ReactNode;
  /** 見出しを止める位置。画面の上に別の帯があるときに変える */
  headClass?: string;
}) {
  const first = messages.length === 0;
  return (
    <>
      {first && <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-[30rem] [mask-image:linear-gradient(#000_55%,transparent)]" />}
      <div id={CHAT_HEAD_ID} className={`sticky z-10 -mt-5 ${first ? "" : "bg-canvas"} ${headClass}`}>
        <div className={`-mx-5 flex items-center gap-3 px-5 py-3 ${first ? "" : "border-b border-gray-200"}`}>
          <SalonFace salon={salon} className="h-12 w-12 rounded-full ring-2 ring-white/80" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{salon.supporterName}</p>
            <p className="truncate text-xs text-gray-700">{salon.name}</p>
          </div>
          {!first && (
            <Link href={`${base}/chat/talks`} className="inline-flex min-h-11 shrink-0 items-center text-sm">
              これまでの話
            </Link>
          )}
        </div>
        {top}
      </div>
      <div className="flex-1 space-y-4 pt-2">
        {first && (
          <div className="pt-10">
            <h1 className="phrase headline break-words text-[2.2rem] leading-[1.32]">
              {greeting(new Date())}、
              <br />
              {name}さん
            </h1>
            <p className="phrase mt-3 text-[15px] leading-relaxed">
              いつでも相談してください。{salon.supporterName}
              {salon.phase1HoldAll ? "が読んで、お返事します。" : "の考え方でお返事します。"}
            </p>
          </div>
        )}
        {older}
        <FirstUnreadKeeper id={firstUnread}>
          <ChatLog base={base} salon={salon} messages={messages} />
        </FirstUnreadKeeper>
        {pending && (
          <p className="text-center text-xs leading-relaxed text-gray-600">
            {salon.supporterName}に届きました
            <br />
            {usual ? `いつもは、${usual}くらいで返しています` : "お返事をお待ちください"}
          </p>
        )}
      </div>
    </>
  );
}

/** やりとりの吹き出し。日が変わるところに日付を入れる */
export function ChatLog({ base, salon, messages }: { base: string; salon: ChatSalon; messages: ChatMessage[] }) {
  const today = jstDay(new Date());
  return messages.map((m, i) => {
    const mine = m.sender === "CLIENT";
    const day = jstDay(m.createdAt);
    const newDay = i === 0 || jstDay(messages[i - 1].createdAt) !== day;
    const theirs = !mine && m.sender !== "SYSTEM";
    // 先生の言葉が続くときは、顔と名前は最初だけ
    const face = theirs && (newDay || messages[i - 1].sender === "CLIENT" || messages[i - 1].sender === "SYSTEM");
    return (
      <div key={m.id} className="space-y-4">
        {newDay && (
          <p className="text-center">
            <span className="inline-block rounded-full bg-black/6 px-3 py-1 text-xs text-gray-700">{dayLabel(day, today)}</span>
          </p>
        )}
        {theirs && <NewReplyLine messageId={m.id} />}
        <div className={`relative flex flex-col gap-2 ${mine ? "items-end" : "items-start"} ${theirs ? "pl-12" : ""}`}>
          {face && <SalonFace salon={salon} className="absolute left-0 top-0 h-10 w-10 rounded-full" textClass="text-base" />}
          {face && <p className="-mb-1 text-xs text-gray-600">{salon.supporterName}</p>}
          <div
            className={`max-w-[85%] whitespace-pre-wrap break-words rounded-3xl px-5 py-3 text-[15px] leading-relaxed ${
              mine ? "rounded-br-md bg-brand-200 text-gray-900" : m.sender === "SYSTEM" ? "border border-red-200 bg-red-50 text-red-900" : "rounded-tl-md bg-white shadow-xs"
            }`}
          >
            {m.sender === "SYSTEM" && <p className="mb-1 text-xs font-medium text-gray-500">大切なお知らせ</p>}
            {m.voice && <VoicePlayer messageId={m.id} durationSec={m.voice.durationSec} hasText={m.body !== VOICE_ONLY_TEXT} />}
            {!(m.voice && m.body === VOICE_ONLY_TEXT) && m.body}
            <p className={`mt-1 text-[11px] ${mine ? "text-gray-700" : "text-gray-500"}`}>
              {fmtTime(m.createdAt)}
              {m.aiAssisted && salon.showAiNote && "・AIの補助あり"}
            </p>
          </div>
          {m.card && <IdeaCardLink card={m.card} base={base} />}
        </div>
      </div>
    );
  });
}
