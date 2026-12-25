import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { toShown } from "@/lib/ideaData";
import { KIND_LABEL, numbered } from "@/lib/ideas";
import { dayLabel } from "@/lib/time";
import { BackHead } from "@/components/BackHead";
import { Icon } from "@/components/Icons";
import { IdeaView } from "@/components/client/IdeaView";
import { PanelButton } from "@/components/SidePanel";
import { deleteIdea, hideIdea } from "../actions";

const SAVED: Record<string, string> = {
  pending: "保存しました。相談者には、まだ前のものが見えています。",
};

/** 見せているもの1つ。見た人の数と、できること */
export default async function LiveIdea({ params, searchParams }: PageProps<"/s/ideas/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const { saved } = await searchParams;
  const row = await prisma.idea.findFirst({ where: { id, salonId: me.salonId }, include: { category: true } });
  if (!row) notFound();
  if (!row.publishedAt) redirect(`/s/ideas/${row.id}/edit`);
  const [[idea], salon, seen, talked, clients, live] = await Promise.all([
    toShown([row]),
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, select: { supporterName: true } }),
    prisma.ideaView.count({ where: { ideaId: id } }),
    prisma.ideaView.count({ where: { ideaId: id, talkedAt: { not: null } } }),
    prisma.user.count({ where: { salonId: me.salonId, role: "CLIENT" } }),
    prisma.idea.findMany({ where: { salonId: me.salonId, publishedAt: { not: null } }, select: { id: true, order: true } }),
  ]);
  const no = numbered(live).find((i) => i.id === id)?.no;
  const what = KIND_LABEL[idea.kind];
  const message = typeof saved === "string" ? SAVED[saved] : undefined;

  return (
    <div className="max-w-xl space-y-5 lg:max-w-5xl">
      <BackHead href="/s/ideas" title={`見せている${what}`} />
      {message && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          {message}
        </p>
      )}
      <div className="space-y-5 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8 lg:space-y-0">
        <div className="theme-client relative isolate overflow-hidden rounded-3xl border border-gray-300 bg-canvas px-5 pb-6 text-gray-900">
          <IdeaView idea={idea} no={no} by={salon.supporterName} />
        </div>
        <div className="space-y-5">
          <p className="text-sm leading-relaxed text-gray-600">
            {dayLabel(row.publishedAt)}から見せています{row.category && `・${row.category.name}`}
          </p>
          <dl className="grid grid-cols-2 border-y border-gray-200 py-4">
            {[
              { n: seen, label: `見た人（${clients}人中）` },
              { n: talked, label: "思ったことを話した人" },
            ].map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="text-xs text-gray-600">{s.label}</dt>
                <dd className="text-3xl font-bold tabular-nums">
                  {s.n}
                  <span className="ml-0.5 text-sm">人</span>
                </dd>
              </div>
            ))}
          </dl>
          <Link href={`/s/ideas/${id}/edit`} className="btn-primary h-13 w-full text-base">
            {row.pending ? "直しかけの続き" : `${what}を直す`}
          </Link>
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
            <Link href="/s/ideas/order" className="flex min-h-15 items-center gap-3 px-4 py-3">
              <span className="flex-1">
                <span className="block font-bold">読む順番を変える</span>
                <span className="mt-0.5 block text-xs text-gray-600">いまは No.{no} です</span>
              </span>
              <Icon name="next" className="h-4 w-4 text-gray-400" />
            </Link>
            <Link href="/s/clients?g=wait" className="flex min-h-15 items-center gap-3 px-4 py-3">
              <span className="flex-1">
                <span className="block font-bold">相談の返事に添える</span>
                <span className="mt-0.5 block text-xs text-gray-600">「相談者」のチャットで、返事といっしょに送れます</span>
              </span>
              <Icon name="next" className="h-4 w-4 text-gray-400" />
            </Link>
            <form action={hideIdea}>
              <input type="hidden" name="id" value={id} />
              <button className="flex min-h-15 w-full items-center gap-3 px-4 py-3 text-left">
                <span className="flex-1">
                  <span className="block font-bold">見せるのをやめる</span>
                  <span className="mt-0.5 block text-xs text-gray-600">下書きに戻します。いつでもまた見せられます</span>
                </span>
                <Icon name="next" className="h-4 w-4 text-gray-400" />
              </button>
            </form>
          </div>
          <div className="text-center">
            <PanelButton label="削除する" title="削除しますか？" buttonClass="min-h-11 px-4 text-sm font-bold text-red-700">
              <p className="text-sm leading-relaxed">元に戻せません。見せるのをやめるだけなら、下書きに戻せます。</p>
              <form action={hideIdea}>
                <input type="hidden" name="id" value={id} />
                <button className="btn-primary h-13 w-full text-base">下書きに戻す</button>
              </form>
              <form action={deleteIdea}>
                <input type="hidden" name="id" value={id} />
                <button className="btn-danger h-13 w-full text-base">削除する</button>
              </form>
            </PanelButton>
          </div>
        </div>
      </div>
    </div>
  );
}
