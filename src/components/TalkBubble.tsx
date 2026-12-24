import type { Sender } from "@prisma/client";
import { fmtDate } from "@/lib/labels";
import { DAY_MS, agoLabel, now } from "@/lib/time";
import { VOICE_ONLY_TEXT } from "@/lib/voice";
import { VoicePlayer } from "./VoicePlayer";

const WHO: Record<Sender, string> = { CLIENT: "", SUPPORTER: "先生・", AI: "分身（自動）・", SYSTEM: "自動の案内・" };

/** 先生の画面で見る、やりとりの1通。相談者は左、先生は右 */
export function TalkBubble({
  message: m,
  big = false,
}: {
  message: { id: string; sender: Sender; body: string; createdAt: Date; voice?: { durationSec: number } | null };
  big?: boolean;
}) {
  const mine = m.sender !== "CLIENT";
  const color = m.sender === "SYSTEM" ? "bg-red-50 text-red-900" : mine ? "bg-brand-100" : "bg-gray-100";
  const when = now() - m.createdAt.getTime() < DAY_MS ? agoLabel(m.createdAt) : fmtDate(m.createdAt);
  return (
    <div className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
      <div className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl leading-relaxed ${color} ${big ? "px-4 py-3 text-[17px] font-bold" : "px-3.5 py-2.5 text-[15px]"}`}>
        {m.voice && <VoicePlayer messageId={m.id} durationSec={m.voice.durationSec} hasText={m.body !== VOICE_ONLY_TEXT} />}
        {!(m.voice && m.body === VOICE_ONLY_TEXT) && m.body}
      </div>
      <p className="mt-0.5 text-[11px] text-gray-600">
        {WHO[m.sender]}
        {when}
      </p>
    </div>
  );
}
