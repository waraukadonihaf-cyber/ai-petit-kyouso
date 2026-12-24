import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { isReply, lookSalon, sampleMessages, sampleWorks } from "@/lib/lookSample";
import { AllRecordsView, DailyWordsView, RecordsFrame } from "@/components/client/RecordsView";

export default async function LookRecords({ searchParams }: PageProps<"/look/records">) {
  const me = await requireSalonUser("SUPPORTER");
  const all = (await searchParams).tab === "all";
  const salon = await lookSalon(me.salonId);
  const messages = sampleMessages();
  return (
    <RecordsFrame base={LOOK_BASE} all={all}>
      {all ? (
        <AllRecordsView salon={salon} messages={messages} works={sampleWorks(salon.dailyWork)} entries={[]} />
      ) : (
        <DailyWordsView base={LOOK_BASE} messages={messages.filter(isReply)} digests={[]} />
      )}
    </RecordsFrame>
  );
}
