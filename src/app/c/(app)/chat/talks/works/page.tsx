import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import { BackHead } from "@/components/BackHead";

/** 前に書いたワーク。いまは新しく書けないが、書いたものと先生のひとことは読める */
export default async function OldWorksPage() {
  const me = await requireSalonUser("CLIENT");
  const [salon, works] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, select: { supporterName: true } }),
    prisma.workEntry.findMany({ where: { clientId: me.id }, orderBy: { createdAt: "desc" } }),
  ]);
  return (
    <div className="space-y-4">
      <BackHead href="/c/chat/talks" title="前に書いたワーク" />
      {works.map((w) => (
        <article key={w.id} className="card space-y-2 px-5">
          <p className="text-xs text-gray-600">
            {fmtDate(w.createdAt)}・{w.prompt}
          </p>
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{w.body}</p>
          {w.reply && (
            <p className="whitespace-pre-wrap rounded-xl bg-canvas p-3 text-sm leading-relaxed">
              {salon.supporterName}から：{w.reply}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
