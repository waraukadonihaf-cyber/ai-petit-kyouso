import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { choiceLabel, fmtDate, reasonColor, reasonLabel } from "@/lib/labels";

export default async function LogsPage() {
  const me = await requireSalonUser("SUPPORTER");
  const [logs, total, grouped] = await Promise.all([
    prisma.approvalLog.findMany({
      where: { salonId: me.salonId },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { holdItem: { include: { client: true } } },
    }),
    prisma.approvalLog.count({ where: { salonId: me.salonId } }),
    prisma.approvalLog.groupBy({ by: ["choice"], where: { salonId: me.salonId }, _count: { _all: true } }),
  ]);
  const asIs = grouped.find((g) => g.choice === "SEND_AS_IS")?._count._all ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">承認の記録</h1>
          <p className="text-sm text-gray-600">
            あなたの選択はすべて残り、「どこまで分身に任せるか」を決める材料になります。
            {total > 0 && ` これまで${total}件、うち「このまま送る」は${Math.round((asIs / total) * 100)}%。`}
          </p>
        </div>
        <Link href="/api/export/approval-logs" className="btn-secondary">
          CSVをダウンロード
        </Link>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="p-3">日時</th>
              <th>相談者</th>
              <th>保留理由</th>
              <th>重さ</th>
              <th>選択</th>
              <th className="pr-3">理由</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="p-3 whitespace-nowrap">{fmtDate(l.createdAt)}</td>
                <td>{l.holdItem.client.name}</td>
                <td>
                  <span className={`badge ${reasonColor[l.reason]}`}>{reasonLabel[l.reason]}</span>
                </td>
                <td>L{l.level}</td>
                <td>{choiceLabel[l.choice]}</td>
                <td className="pr-3">{l.note || "—"}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={6} className="p-3 text-gray-500">まだ記録はありません。</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
