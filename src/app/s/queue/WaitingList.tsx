import Link from "next/link";
import type { HoldReason } from "@prisma/client";
import { prisma } from "@/lib/db";
import { byPerson, replyOrder } from "@/lib/clientBoard";
import { reasonLabel } from "@/lib/labels";
import { supporterNav } from "@/lib/supporterNav";
import { ReplyTabs } from "@/components/ReplyTabs";
import { WaitingCard } from "@/components/WaitingCard";

/** 待っている人がこれより多いときだけ、理由でしぼりこむボタンを出す */
const FILTER_FROM = 8;
const FILTERS: (HoldReason | "ALL")[] = ["ALL", "CAUTION", "DIRECT", "NEW_BELIEF", "REVIEW", "NONE"];
export const filterOf = (v: unknown) => FILTERS.find((f) => f === v) ?? "ALL";

/** 返事を待っている人。急ぎの人が先、ほかは長く待っている順 */
async function waitingPeople(salonId: string, filter: HoldReason | "ALL") {
  const found = await prisma.holdItem.findMany({ where: { salonId, status: "PENDING" }, include: { client: true, message: true } });
  return replyOrder(byPerson(found).filter((p) => filter === "ALL" || p.reason === filter));
}

/** 「返す」の一覧。selectedId は、PCで右に開いている人 */
export async function WaitingList({ salonId, filter, selectedId }: { salonId: string; filter: HoldReason | "ALL"; selectedId?: string }) {
  const [salon, { urgent, rest }, nav] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: salonId } }),
    waitingPeople(salonId, filter),
    supporterNav(salonId),
  ]);
  return (
    <div className="space-y-4">
      <ReplyTabs on="queue" pending={nav.pending} works={nav.works} />
      {(filter !== "ALL" || nav.pending >= FILTER_FROM) && (
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <Link
              key={f}
              href={f === "ALL" ? "/s/queue" : `/s/queue?reason=${f}`}
              className={`rounded-full border px-3 py-2 text-xs font-bold ${filter === f ? "border-fill bg-fill text-on-fill" : "border-gray-300 bg-white"}`}
            >
              {f === "ALL" ? "すべて" : reasonLabel[f]}
            </Link>
          ))}
        </div>
      )}
      {urgent.length + rest.length === 0 && <p className="card text-sm text-gray-600">いま、待っている人はいません。</p>}
      {[
        { heading: "先に返す", list: urgent },
        { heading: "長く待っている順", list: rest },
      ]
        .filter((g) => g.list.length > 0)
        .map((g) => (
          <section key={g.heading}>
            <h2 className="mb-2 font-bold">{g.heading}</h2>
            <ul className="space-y-2.5">
              {g.list.map((p) => (
                <li key={p.clientId}>
                  <WaitingCard
                    href={`/s/clients/${p.clientId}?from=queue${filter !== "ALL" ? `&reason=${filter}` : ""}`}
                    name={p.client.name}
                    body={p.latest.message.body}
                    reason={p.reason}
                    since={p.createdAt}
                    count={p.count}
                    selected={selectedId === p.clientId}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      <p className="text-xs leading-relaxed text-gray-600">
        {salon.phase1HoldAll ? "いまは全件を確認する期間です。返事は、すべて先生が確認してから送ります。" : "分身が判断を保留したものだけが届きます。"}
        直した内容は、次から分身の下書きに反映されます。
      </p>
    </div>
  );
}
