import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { CHAT_STEP, chatMessages } from "@/lib/chatMessages";
import { DRAFTING, DRAFT_MAX_MS } from "@/lib/consult";
import { talkAbout } from "@/lib/ideas";
import { now } from "@/lib/time";
import { MarkChatSeen } from "./MarkChatSeen";
import { ChatForm } from "./ChatForm";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ChatScroll } from "@/components/client/ChatScroll";
import { ChatView } from "@/components/client/ChatView";

export default async function ChatPage({ searchParams }: PageProps<"/c/chat">) {
  const me = await requireSalonUser("CLIENT");
  const { about, show } = await searchParams;
  const take = Math.max(CHAT_STEP, Math.min(Math.floor(Number(show)) || 0, 5000));
  const [salon, { messages, hasOlder }, pending, drafting, idea] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } }),
    chatMessages(me, take),
    prisma.holdItem.count({ where: { clientId: me.id, status: "PENDING" } }),
    prisma.holdItem.count({ where: { clientId: me.id, status: "PENDING", aiMode: DRAFTING, createdAt: { gt: new Date(now() - DRAFT_MAX_MS) } } }),
    typeof about === "string" ? prisma.idea.findFirst({ where: { id: about, salonId: me.salonId, publishedAt: { not: null } } }) : null,
  ]);
  const last = messages.at(-1);
  const older = new URLSearchParams({ ...(idea && { about: idea.id }), show: String(take + CHAT_STEP) });

  return (
    <div className="flex flex-1 flex-col gap-3">
      {pending > 0 && <AutoRefresh seconds={drafting > 0 ? 4 : 20} />}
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
