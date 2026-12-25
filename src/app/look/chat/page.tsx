import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { SAMPLE_CLIENT, lookSalon, sampleMessages } from "@/lib/lookSample";
import { usualReply } from "@/lib/support";
import { Icon } from "@/components/Icons";
import { ChatView } from "@/components/client/ChatView";

export default async function LookChat() {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, usual] = await Promise.all([lookSalon(me.salonId), usualReply(me.salonId)]);
  return (
    <div className="flex flex-1 flex-col gap-3">
      <ChatView base={LOOK_BASE} salon={salon} name={SAMPLE_CLIENT.name} messages={sampleMessages()} pending usual={usual} headClass="top-[3.25rem]" />
      <div className="sticky bottom-20 bg-canvas py-3">
        <div className="glass flex items-center gap-2 rounded-[2rem] p-2 pl-5 text-gray-500">
          <span className="flex-1">いま、どんなことがありましたか？</span>
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-fill text-on-fill">
            <Icon name="up" />
          </span>
        </div>
      </div>
    </div>
  );
}
