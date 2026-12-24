import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { beliefUsage } from "@/lib/ideaHintData";
import { BackHead } from "@/components/BackHead";
import { BottomBar } from "@/components/BottomBar";
import { updateBelief } from "../actions";
import { Autonomy } from "../Autonomy";
import { BeliefFields } from "../TeachFlow";

export default async function BeliefPage({ params }: PageProps<"/s/beliefs/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const [belief, usage, salon] = await Promise.all([
    prisma.belief.findFirst({ where: { id, salonId: me.salonId } }),
    beliefUsage(me.salonId),
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
  ]);
  if (!belief) notFound();
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/beliefs" title="教えたこと" />
      <p className="text-sm text-gray-600">この30日で、返事に{usage.get(belief.title) ?? 0}回使いました。</p>
      <form action={updateBelief} className="space-y-4">
        <input type="hidden" name="id" value={belief.id} />
        <BeliefFields initial={belief} />
        <Autonomy phase1={salon.phase1HoldAll} value={belief.autonomy} />
        <label className="flex min-h-13 items-center gap-3 rounded-xl border border-gray-200 px-3.5 text-[15px]">
          <input type="checkbox" name="active" defaultChecked={belief.active} className="h-5 w-5 accent-brand-600" />
          分身が、この考え方を使う
        </label>
        <BottomBar>
          <button className="btn-primary h-13 w-full text-base">保存する</button>
        </BottomBar>
      </form>
    </div>
  );
}
