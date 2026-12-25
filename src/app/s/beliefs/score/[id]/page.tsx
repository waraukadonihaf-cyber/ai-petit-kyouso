import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { dayLabel } from "@/lib/time";
import { BackHead } from "@/components/BackHead";

/** 分身の下書きと、先生が直した返事を並べて見る */
export default async function FixPage({ params }: PageProps<"/s/beliefs/score/[id]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { id } = await params;
  const log = await prisma.approvalLog.findFirst({ where: { id, salonId: me.salonId, choice: "EDIT_SEND" }, include: { holdItem: { select: { client: { select: { name: true } } } } } });
  if (!log) notFound();
  const box = "whitespace-pre-wrap break-words rounded-xl p-4 text-[15px] leading-relaxed";
  const name = `${log.holdItem.client.name}さん`;
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/beliefs/score" title="先生が直した返事" />
      <p className="text-sm text-gray-600">
        {name}への返事・{dayLabel(log.createdAt)}
        {log.note && `・「${log.note}」`}
      </p>
      <section>
        <h2 className="mb-1.5 text-sm font-bold text-gray-600">分身の下書き</h2>
        <p className={`${box} bg-gray-100`}>{log.originalDraft}</p>
      </section>
      <section>
        <h2 className="mb-1.5 text-sm font-bold text-brand-700">先生が送った返事</h2>
        <p className={`${box} bg-brand-50`}>{log.sentText}</p>
      </section>
      <p className="phrase text-sm leading-relaxed text-gray-700">
        分身は、{name}への返事を書くとき、先生が最近直した返事と、自分で書いた返事を、合わせて5件までお手本にします。ほかの相談者への返事には使いません。どの返事にもいかしたいときは、考え方に書き足してください。
      </p>
      <Link href={`/s/beliefs/teach?log=${log.id}`} className="btn-secondary h-13 w-full text-base">
        この直しを、考え方に書き足す
      </Link>
    </div>
  );
}
