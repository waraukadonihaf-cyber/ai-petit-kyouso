import Link from "next/link";
import type { ReactNode } from "react";
import type { Message, Salon } from "@prisma/client";
import type { IdeaCard } from "@/lib/ideaData";
import { jstDay } from "@/lib/platform";
import { dayLabel } from "@/lib/talkText";
import { VOICE_ONLY_TEXT } from "@/lib/voice";
import { SalonFace } from "@/components/SalonFace";
import { VoicePlayer } from "@/components/VoicePlayer";
import { IdeaCardLink } from "./IdeaCardLink";

const fmtTime = (d: Date) => new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", hour: "numeric", minute: "2-digit" }).format(d);

export type ChatMessage = Pick<Message, "id" | "sender" | "body" | "createdAt" | "aiAssisted"> & { voice: { durationSec: number } | null; card: IdeaCard | null };

/** 相談者の「相談」の画面（入力欄はのぞく）。見出しは、さかのぼっている間も上に残す */
export function ChatView({
  base,
  salon,
  messages,
  pending,
  older,
  headClass = "top-0",
}: {
  base: string;
  salon: Salon & { photo: { updatedAt: Date } | null };
  messages: ChatMessage[];
  pending: number;
  /** やりとりの上に置く、前の話を足す部品 */
  older?: ReactNode;
  /** 見出しを止める位置。画面の上に別の帯があるときに変える */
  headClass?: string;
}) {
  return (
    <>
      <div className={`sticky z-10 -mx-5 flex items-center gap-3 border-b border-gray-200 bg-canvas px-5 py-3 ${headClass}`}>
        <SalonFace salon={salon} className="h-12 w-12 rounded-full" />
        <div className="min-w-0 flex-1">
          <h1 className="font-bold">{salon.supporterName}</h1>
          {salon.phase1HoldAll && <p className="phrase text-xs text-gray-600">先生が読んで、お返事します</p>}
        </div>
        {messages.length > 0 && (
          <Link href={`${base}/chat/talks`} className="btn-secondary h-10 px-4 text-[13px]">
            これまでの話
          </Link>
        )}
      </div>
      <div className="flex-1 space-y-4">
        {messages.length === 0 && (
          <p className="phrase rounded-card bg-white p-6 headline text-lg leading-relaxed">
            どんなことでも、あなたの言葉で書いてください。{salon.supporterName}{salon.phase1HoldAll ? "が読んで、お返事します。" : "の考え方でお返事します。"}
          </p>
        )}
        {older}
        <ChatLog base={base} salon={salon} messages={messages} />
        {pending > 0 && (
          <p className="text-center text-xs text-gray-500">{salon.supporterName}に届きました。お返事をお待ちください。</p>
        )}
      </div>
    </>
  );
}

/** やりとりの吹き出し。日が変わるところに日付を入れる */
export function ChatLog({ base, salon, messages }: { base: string; salon: { supporterName: string; showAiNote: boolean }; messages: ChatMessage[] }) {
  const today = jstDay(new Date());
  return messages.map((m, i) => {
    const mine = m.sender === "CLIENT";
    const day = jstDay(m.createdAt);
    const newDay = i === 0 || jstDay(messages[i - 1].createdAt) !== day;
    return (
      <div key={m.id} className="space-y-4">
        {newDay && (
          <p className="text-center">
            <span className="inline-block rounded-full bg-black/6 px-3 py-1 text-xs text-gray-700">{dayLabel(day, today)}</span>
          </p>
        )}
        <div className={`flex flex-col gap-2 ${mine ? "items-end" : "items-start"}`}>
          <div
            className={`max-w-[85%] whitespace-pre-wrap break-words rounded-3xl px-5 py-3 text-[15px] leading-relaxed ${
              mine ? "rounded-br-md bg-brand-200 text-gray-900" : m.sender === "SYSTEM" ? "border border-red-200 bg-red-50 text-red-900" : "rounded-tl-md bg-white shadow-xs"
            }`}
          >
            {!mine && <p className="mb-1 text-xs font-medium text-gray-500">{m.sender === "SYSTEM" ? "大切なお知らせ" : salon.supporterName}</p>}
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
