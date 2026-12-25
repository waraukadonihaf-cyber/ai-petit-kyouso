import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { CHAT_STEP, chatMessages, unreadReplies } from "@/lib/chatMessages";
import { cancelledEvents, clientEvents } from "@/lib/eventData";
import { movedEvents } from "@/lib/events";
import { talkAbout } from "@/lib/ideas";
import { usualReply } from "@/lib/support";
import { MarkChatSeen } from "./MarkChatSeen";
import { ChatForm } from "./ChatForm";
import { ChatScroll } from "@/components/client/ChatScroll";
import { ChatTopRow } from "@/components/client/ChatTopRow";
import { ChatView } from "@/components/client/ChatView";

export default async function ChatPage({ searchParams }: PageProps<"/c/chat">) {
  const me = await requireSalonUser("CLIENT");
  const { about, show } = await searchParams;
  const take = Math.max(CHAT_STEP, Math.min(Math.floor(Number(show)) || 0, 5000));
  const [salon, { messages, hasOlder }, pending, unread, events, cancelled, idea] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } }),
    chatMessages(me, take),
    prisma.holdItem.findFirst({ where: { clientId: me.id, status: "PENDING" }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    unreadReplies(me),
    clientEvents(me.salonId, me.id),
    cancelledEvents(me.id),
    typeof about === "string" ? prisma.idea.findFirst({ where: { id: about, salonId: me.salonId, publishedAt: { not: null } } }) : null,
  ]);
  const usual = pending && (await usualReply(me.salonId, pending.createdAt));
  const last = messages.at(-1);
  const older = new URLSearchParams({ ...(idea && { about: idea.id }), show: String(take + CHAT_STEP) });

  return (
    <div className="flex flex-1 flex-col gap-3">
      {last && <MarkChatSeen lastId={last.id} />}
      <ChatView
        base={CLIENT_BASE}
        salon={salon}
        messages={messages}
        name={me.name}
        pending={Boolean(pending)}
        usual={usual}
        firstUnread={unread[0]?.id}
        top={<ChatTopRow base={CLIENT_BASE} next={events.mine[0]} moved={movedEvents(events.mine, me.id)[0]?.event} cancelled={cancelled[0]} />}
        older={last && <ChatScroll firstId={messages[0].id} lastId={last.id} lastIsMine={last.sender === "CLIENT"} olderHref={hasOlder ? `/c/chat?${older}` : null} />}
      />
      <div className="sticky bottom-20 bg-canvas py-3">
        <ChatForm key={idea?.id} initial={idea ? talkAbout(idea) : ""} aboutId={idea?.id} />
      </div>
    </div>
  );
}
