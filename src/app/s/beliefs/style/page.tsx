import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { splitWords } from "@/lib/beliefText";
import { BackHead } from "@/components/BackHead";
import { StyleForm } from "./StyleForm";

export default async function StylePage() {
  const me = await requireSalonUser("SUPPORTER");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });
  return (
    <div className="max-w-xl space-y-4">
      <BackHead href="/s/beliefs" title="話し方" />
      <StyleForm howToCall={salon.howToCall} wordsUse={splitWords(salon.wordsUse)} wordsAvoid={splitWords(salon.wordsAvoid)} sessionInviteText={salon.sessionInviteText} />
    </div>
  );
}
