import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import { talkAbout } from "@/lib/ideas";
import { VOICE_ONLY_TEXT } from "@/lib/voice";
import { ChatForm } from "./ChatForm";
import { AutoRefresh } from "./AutoRefresh";
import { SalonFace } from "@/components/SalonFace";
import { VoicePlayer } from "@/components/VoicePlayer";

export default async function ChatPage({ searchParams }: PageProps<"/c/chat">) {
  const me = await requireSalonUser("CLIENT");
  const { about } = await searchParams;
  const [salon, messages, pending, idea] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } }),
    prisma.message.findMany({ where: { clientId: me.id }, orderBy: { createdAt: "asc" }, take: 200, include: { voice: { select: { durationSec: true } } } }),
    prisma.holdItem.count({ where: { clientId: me.id, status: "PENDING" } }),
    typeof about === "string" ? prisma.idea.findFirst({ where: { id: about, salonId: me.salonId, publishedAt: { not: null } } }) : null,
  ]);

  return (
    <div className="flex flex-1 flex-col gap-3">
      {pending > 0 && <AutoRefresh seconds={20} />}
      <div className="flex items-center gap-3 border-b border-gray-200 pb-3">
        <SalonFace salon={salon} className="h-12 w-12 rounded-full" />
        <div>
          <h1 className="font-bold">{salon.supporterName}</h1>
          {salon.phase1HoldAll && <p className="text-xs text-gray-600">返事は、{salon.supporterName}が確認してから届きます</p>}
        </div>
      </div>
      <div className="flex-1 space-y-4">
        {messages.length === 0 && (
          <p className="phrase rounded-card bg-white p-6 headline text-lg leading-relaxed">
            どんなことでも、あなたの言葉で書いてください。{salon.supporterName}の考え方で返信します。
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender === "CLIENT";
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-3xl px-5 py-3 text-[15px] leading-relaxed ${
                  mine ? "rounded-br-md bg-brand-200 text-gray-900" : m.sender === "SYSTEM" ? "border border-red-200 bg-red-50 text-red-900" : "rounded-tl-md bg-white shadow-xs"
                }`}
              >
                {!mine && (
                  <p className="mb-1 text-xs font-medium text-gray-500">
                    {m.sender === "SYSTEM" ? "大切なお知らせ" : salon.supporterName}
                  </p>
                )}
                {m.voice && <VoicePlayer messageId={m.id} durationSec={m.voice.durationSec} hasText={m.body !== VOICE_ONLY_TEXT} />}
                {!(m.voice && m.body === VOICE_ONLY_TEXT) && m.body}
                <p className={`mt-1 text-[10px] ${mine ? "text-gray-700" : "text-gray-500"}`}>
                  {fmtDate(m.createdAt)}
                  {!mine && m.sender !== "SYSTEM" && !m.voice && salon.showAiNote && "・AIの補助あり"}
                </p>
              </div>
            </div>
          );
        })}
        {pending > 0 && (
          <p className="text-center text-xs text-gray-500">{salon.supporterName}が確認中です。返信までしばらくお待ちください。</p>
        )}
      </div>
      <div className="sticky bottom-20 bg-canvas py-3">
        <ChatForm key={idea?.id} initial={idea ? talkAbout(idea) : ""} />
      </div>
    </div>
  );
}
