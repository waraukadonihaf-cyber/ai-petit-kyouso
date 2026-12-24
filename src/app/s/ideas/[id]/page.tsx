import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { toShown } from "@/lib/ideaData";
import { KIND_LABEL } from "@/lib/ideas";
import { dayLabel } from "@/lib/time";
import { BackHead } from "@/components/BackHead";
import { Icon } from "@/components/Icons";
import { PanelButton } from "@/components/SidePanel";
import { deleteIdea, hideIdea, pinIdea } from "../actions";
import { IdeaMini } from "../IdeaMini";

const SAVED: Record<string, string> = {
  pending: "保存しました。相談者には、まだ前のものが見えています。",
  pinned: "一覧のいちばん上に出しました。",
  unpinned: "もとの並び順に戻しました。",
};

/** 見せているもの1つ。見た人の数と、できること */
export default async function LiveIdea({ params, searchParams }: PageProps<"/s/ideas/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const { saved } = await searchParams;
  const row = await prisma.idea.findFirst({ where: { id, salonId: me.salonId }, include: { category: true } });
  if (!row) notFound();
  if (!row.publishedAt) redirect(`/s/ideas/${row.id}/edit`);
  const [[idea], seen, talked, clients] = await Promise.all([
    toShown([row]),
    prisma.ideaView.count({ where: { ideaId: id } }),
    prisma.ideaView.count({ where: { ideaId: id, talkedAt: { not: null } } }),
    prisma.user.count({ where: { salonId: me.salonId, role: "CLIENT" } }),
  ]);
  const what = KIND_LABEL[idea.kind];
  const message = typeof saved === "string" ? SAVED[saved] : undefined;

  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/ideas" title={`見せている${what}`} />
      {message && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          {message}
        </p>
      )}
      <Link href={`${LOOK_BASE}/ideas/${id}`} className="flex items-center gap-4 rounded-xl">
        <IdeaMini idea={idea} />
        <span className="min-w-0 flex-1">
          <span className="phrase block break-words text-xl font-bold leading-snug">{idea.title}</span>
          <span className="mt-1 block text-xs text-gray-600">
            {dayLabel(row.publishedAt)}から見せています{row.category && `・${row.category.name}`}
          </span>
          <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700">
            <Icon name="eye" className="h-4.5 w-4.5" />
            相談者からの見え方
          </span>
        </span>
      </Link>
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
        <form action={pinIdea}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="pin" value={row.pinnedAt ? "0" : "1"} />
          <button role="switch" aria-checked={row.pinnedAt !== null} className="flex min-h-15 w-full items-center gap-3 px-4 text-left font-bold">
            <span className="flex-1">一覧のいちばん上に出す</span>
            <span aria-hidden className={`flex h-7 w-12 rounded-full p-0.5 ${row.pinnedAt ? "justify-end bg-fill" : "bg-gray-300"}`}>
              <span className="h-6 w-6 rounded-full bg-white shadow-sm" />
            </span>
          </button>
        </form>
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
  );
}
