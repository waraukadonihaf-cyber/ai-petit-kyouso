import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import { ReplyTabs } from "@/components/ReplyTabs";
import { supporterNav } from "@/lib/supporterNav";
import { MOODS } from "@/lib/platform";
import { replyWork } from "./actions";

export default async function WorksPage({ searchParams }: PageProps<"/s/works">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const showAll = sp.all === "1";
  const nav = await supporterNav(me.salonId);
  const works = await prisma.workEntry.findMany({
    where: { salonId: me.salonId, ...(showAll ? {} : { reply: "" }) },
    include: { client: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-4">
      <ReplyTabs on="works" pending={nav.pending} works={nav.works} />
      <p className="text-sm text-gray-600">相談者が書いた「今日のワーク」です。ひとこと返すと、相談者の「これまでの話」の下にある「前に書いたワーク」に届きます。いまは、相談者のホームにワークを出していないので、新しい回答は届きません。</p>
      <Link href={showAll ? "/s/works" : "/s/works?all=1"} className="inline-block py-1 text-sm font-bold text-brand-700 underline">
        {showAll ? "まだ返していないものだけ見る" : "返したものも見る"}
      </Link>
      {works.length === 0 ? (
        <p className="card text-sm text-gray-500">{showAll ? "まだ回答はありません。" : "返していない回答はありません。"}</p>
      ) : (
        <ul className="space-y-3">
          {works.map((w) => (
            <li key={w.id} className="card space-y-2">
              <p className="text-xs text-gray-500">
                <Link href={`/s/clients/${w.clientId}`} className="font-medium text-gray-800 underline">
                  {w.client.name}さん
                </Link>
                ・{fmtDate(w.createdAt)}
                {w.mood && `・気持ち：${MOODS.find((m) => m.value === w.mood)?.label}`}
              </p>
              <p className="text-xs text-gray-500">問い：{w.prompt}</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{w.body}</p>
              <form action={replyWork} className="flex gap-2">
                <input type="hidden" name="id" value={w.id} />
                <textarea name="reply" rows={2} className="input" defaultValue={w.reply} placeholder="ひとこと返す" />
                <button className="btn-primary self-end">{w.reply ? "直す" : "返す"}</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
