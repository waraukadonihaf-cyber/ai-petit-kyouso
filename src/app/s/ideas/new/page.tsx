import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { Icon } from "@/components/Icons";
import { BeliefMemo } from "../BeliefMemo";
import { IdeaForm } from "../IdeaForm";

export default async function NewIdea({ searchParams }: PageProps<"/s/ideas/new">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const video = sp.kind === "video";
  const belief = typeof sp.belief === "string" ? await prisma.belief.findFirst({ where: { id: sp.belief, salonId: me.salonId } }) : null;

  return (
    <div className="max-w-xl space-y-5">
      <h1 className="flex items-center gap-2 text-xl font-bold">
        <Link href="/s/ideas" aria-label="一覧へもどる">
          <Icon name="back" />
        </Link>
        {video ? "動画を載せる" : "文章を書く"}
      </h1>
      {belief && <BeliefMemo belief={belief} />}
      <IdeaForm kind={video ? "VIDEO" : "TEXT"} initial={belief ? { beliefId: belief.id, title: belief.title } : {}} />
    </div>
  );
}
