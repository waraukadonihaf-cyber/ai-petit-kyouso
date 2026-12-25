import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { salonCategories } from "@/lib/beliefStore";
import { serverTranscription } from "@/lib/transcribe";
import { BackHead } from "@/components/BackHead";
import { TryChat } from "./TryChat";

export default async function TryPage() {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, categories] = await Promise.all([prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }), salonCategories(me.salonId)]);
  return (
    <div className="max-w-xl space-y-4">
      <BackHead href="/s/beliefs" title="試しに相談してみる" />
      <p className="text-xs text-gray-600">練習です。相談者には届きません。記録にも残りません。</p>
      <TryChat phase1={salon.phase1HoldAll} categories={categories} serverTranscription={serverTranscription()} />
    </div>
  );
}
