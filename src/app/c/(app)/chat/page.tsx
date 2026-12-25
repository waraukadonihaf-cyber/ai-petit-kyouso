import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { chatMessages } from "@/lib/chatMessages";
import { talkAbout } from "@/lib/ideas";
import { MarkChatSeen } from "./MarkChatSeen";
import { ChatForm } from "./ChatForm";
import { AutoRefresh } from "./AutoRefresh";
import { ChatView } from "@/components/client/ChatView";

export default async function ChatPage({ searchParams }: PageProps<"/c/chat">) {
  const me = await requireSalonUser("CLIENT");
  const { about } = await searchParams;
  const [salon, messages, pending, idea] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } }),
    chatMessages(me),
    prisma.holdItem.count({ where: { clientId: me.id, status: "PENDING" } }),
    typeof about === "string" ? prisma.idea.findFirst({ where: { id: about, salonId: me.salonId, publishedAt: { not: null } } }) : null,
  ]);

  return (
    <div className="flex flex-1 flex-col gap-3">
      {pending > 0 && <AutoRefresh seconds={20} />}
      {messages.length > 0 && <MarkChatSeen lastId={messages[messages.length - 1].id} />}
      <ChatView base={CLIENT_BASE} salon={salon} messages={messages} pending={pending} />
      <div className="sticky bottom-20 bg-canvas py-3">
        <ChatForm key={idea?.id} initial={idea ? talkAbout(idea) : ""} aboutId={idea?.id} />
      </div>
    </div>
  );
}
