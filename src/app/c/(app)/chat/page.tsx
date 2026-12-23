import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import { VOICE_ONLY_TEXT } from "@/lib/voice";
import { ChatForm } from "./ChatForm";
import { AutoRefresh } from "./AutoRefresh";
import { VoicePlayer } from "@/components/VoicePlayer";

export default async function ChatPage() {
  const me = await requireSalonUser("CLIENT");
  const [salon, messages, pending] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.message.findMany({ where: { clientId: me.id }, orderBy: { createdAt: "asc" }, take: 200, include: { voice: { select: { durationSec: true } } } }),
    prisma.holdItem.count({ where: { clientId: me.id, status: "PENDING" } }),
  ]);

  return (
    <div className="flex flex-1 flex-col gap-3">
      {pending > 0 && <AutoRefresh seconds={20} />}
      <div className="flex-1 space-y-3">
        {messages.length === 0 && (
          <p className="rounded-lg bg-white p-4 text-sm text-stone-600">
            どんなことでも、あなたの言葉で書いてください。{salon.supporterName}の考え方で返信します。
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender === "CLIENT";
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm leading-relaxed ${
                  mine ? "bg-teal-700 text-white" : m.sender === "SYSTEM" ? "border border-red-200 bg-red-50 text-red-900" : "bg-white shadow-sm"
                }`}
              >
                {!mine && (
                  <p className="mb-1 text-xs font-medium text-stone-500">
                    {m.sender === "SYSTEM" ? "大切なお知らせ" : salon.supporterName}
                  </p>
                )}
                {m.voice && <VoicePlayer messageId={m.id} durationSec={m.voice.durationSec} hasText={m.body !== VOICE_ONLY_TEXT} />}
                {!(m.voice && m.body === VOICE_ONLY_TEXT) && m.body}
                <p className={`mt-1 text-[10px] ${mine ? "text-teal-100" : "text-stone-400"}`}>
                  {fmtDate(m.createdAt)}
                  {!mine && m.sender !== "SYSTEM" && !m.voice && salon.showAiNote && "・AIの補助あり"}
                </p>
              </div>
            </div>
          );
        })}
        {pending > 0 && (
          <p className="text-center text-xs text-stone-500">{salon.supporterName}が確認中です。返信までしばらくお待ちください。</p>
        )}
      </div>
      <div className="sticky bottom-14 bg-stone-50 py-2">
        <ChatForm />
      </div>
    </div>
  );
}
