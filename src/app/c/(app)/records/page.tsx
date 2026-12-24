import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { wordMessages } from "@/lib/digest";
import { AllRecordsView, DailyWordsView, RecordsFrame } from "@/components/client/RecordsView";

export default async function RecordsPage({ searchParams }: PageProps<"/c/records">) {
  const me = await requireSalonUser("CLIENT");
  const all = (await searchParams).tab === "all";
  return (
    <RecordsFrame base={CLIENT_BASE} all={all}>
      {all ? <AllRecords me={me} /> : <DailyWords clientId={me.id} />}
    </RecordsFrame>
  );
}

async function DailyWords({ clientId }: { clientId: string }) {
  const [messages, digests] = await Promise.all([
    wordMessages(clientId, { take: 300 }),
    prisma.dailyDigest.findMany({ where: { clientId }, orderBy: { day: "desc" }, take: 300 }),
  ]);
  return <DailyWordsView base={CLIENT_BASE} messages={messages} digests={digests} />;
}

async function AllRecords({ me }: { me: { id: string; salonId: string } }) {
  const [salon, messages, works, entries] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.message.findMany({ where: { clientId: me.id, sender: { in: ["CLIENT", "SUPPORTER", "AI"] } }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.workEntry.findMany({ where: { clientId: me.id }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.eventEntry.findMany({ where: { clientId: me.id, event: { cancelledAt: null } }, include: { event: true }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  return <AllRecordsView salon={salon} messages={messages} works={works} entries={entries} />;
}
