import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { unreadReplies } from "@/lib/chatMessages";
import { chatStamp } from "@/lib/chatStamp";
import { ChatWatch } from "@/components/ChatWatch";
import { ClientFrame } from "@/components/client/ClientFrame";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const me = await requireSalonUser("CLIENT");
  const stamp = await chatStamp(me); // 中身より先に取る。あとから届いた分は、次の確認で出る
  const unread = await unreadReplies(me);
  return (
    <ClientFrame base={CLIENT_BASE} unread={unread.length}>
      <ChatWatch stamp={stamp} />
      {children}
    </ClientFrame>
  );
}
