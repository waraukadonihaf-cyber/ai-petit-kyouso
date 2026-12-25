import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";
import { clientTalks, summarizeTalksLater, talkHeading, talkSummaries } from "@/lib/talks";
import { TalksView } from "@/components/client/TalksView";

export default async function TalksPage() {
  const me = await requireSalonUser("CLIENT");
  const [talks, saved, works] = await Promise.all([clientTalks(me.id), talkSummaries(me.id), prisma.workEntry.count({ where: { clientId: me.id } })]);
  summarizeTalksLater(me.id, talks, saved);
  const byDay = new Map(saved.map((s) => [s.day, s]));
  return <TalksView base={CLIENT_BASE} talks={talks.map((t) => ({ day: t.day, ...talkHeading(t, byDay.get(t.day)) }))} hasWorks={works > 0} />;
}
