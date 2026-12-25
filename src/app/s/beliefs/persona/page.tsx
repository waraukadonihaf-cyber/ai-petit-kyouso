import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { personaOf } from "@/lib/persona";
import { serverTranscription } from "@/lib/transcribe";
import { BackHead } from "@/components/BackHead";
import { PersonaForm } from "./PersonaForm";

export default async function PersonaPage() {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, scenes] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.replyScene.findMany({ where: { salonId: me.salonId }, orderBy: { createdAt: "asc" } }),
  ]);
  return (
    <div className="space-y-5">
      <BackHead href="/s/beliefs/inside" title="分身の人格" />
      <PersonaForm initial={personaOf(salon, scenes)} ai={aiEnabled()} serverTranscription={serverTranscription()} />
    </div>
  );
}
