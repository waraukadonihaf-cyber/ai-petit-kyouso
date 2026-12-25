import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { CHAT_STEP, chatMessages } from "@/lib/chatMessages";
import { chatStamp } from "@/lib/chatStamp";
import { talkAbout } from "@/lib/ideas";
import { MarkChatSeen } from "./MarkChatSeen";
import { ChatForm } from "./ChatForm";
import { ChatWatch } from "@/components/ChatWatch";
import { ChatScroll } from "@/components/client/ChatScroll";
import { ChatView } from "@/components/client/ChatView";

export default async function ChatPage({ searchParams }: PageProps<"/c/chat">) {
  const me = await requireSalonUser("CLIENT");
  const { about, show } = await searchParams;
  const take = Math.max(CHAT_STEP, Math.min(Math.floor(Number(show)) || 0, 5000));
  const stamp = await chatStamp(me); // 中身より先に取る。あとから届いた分は、次の確認で出る
  const [salon, { messages, hasOlder }, pending, idea] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } }),
    chatMessages(me, take),
    prisma.holdItem.count({ where: { clientId: me.id, status: "PENDING" } }),
    typeof about === "string" ? prisma.idea.findFirst({ where: { id: about, salonId: me.salonId, publishedAt: { not: null } } }) : null,
  ]);
  const last = messages.at(-1);
  const older = new URLSearchParams({ ...(idea && { about: idea.id }), show: String(take + CHAT_STEP) });

  return (
    <div className="flex flex-1 flex-col gap-3">
      <ChatWatch stamp={stamp} />
      {last && <MarkChatSeen lastId={last.id} />}
      <ChatView
        base={CLIENT_BASE}
        salon={salon}
        messages={messages}
        pending={pending}
        older={last && <ChatScroll firstId={messages[0].id} lastId={last.id} lastIsMine={last.sender === "CLIENT"} olderHref={hasOlder ? `/c/chat?${older}` : null} />}
      />
      <div className="sticky bottom-20 bg-canvas py-3">
        <ChatForm key={idea?.id} initial={idea ? talkAbout(idea) : ""} aboutId={idea?.id} />
      </div>
    </div>
  );
}
