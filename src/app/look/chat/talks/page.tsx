import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { sampleMessages } from "@/lib/lookSample";
import { talkHeading } from "@/lib/talks";
import { groupTalks } from "@/lib/talkText";
import { TalksView } from "@/components/client/TalksView";

export default async function LookTalks() {
  await requireSalonUser("SUPPORTER");
  return <TalksView base={LOOK_BASE} talks={groupTalks(sampleMessages()).map((t) => ({ day: t.day, ...talkHeading(t) }))} />;
}
