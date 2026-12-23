import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import { clientStatus, statusColor, type ClientStatus } from "@/lib/clientStatus";

const FILTERS: (ClientStatus | "全員")[] = ["全員", "要注意", "返信待ち", "離れそう", "新しく入った"];

export default async function ClientsPage({ searchParams }: PageProps<"/s/clients">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const filter = (typeof sp.f === "string" ? sp.f : "全員") as ClientStatus | "全員";

  const clients = await prisma.user.findMany({
    where: {
      salonId: me.salonId,
      role: "CLIENT",
      ...(q ? { OR: [{ name: { contains: q } }, { concern: { contains: q } }] } : {}),
    },
    include: {
      holdItems: { where: { status: "PENDING" }, select: { reason: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });
  const lastClient = await prisma.message.groupBy({
    by: ["clientId"],
    where: { salonId: me.salonId, sender: "CLIENT" },
    _max: { createdAt: true },
  });
  const lastBy = new Map(lastClient.map((m) => [m.clientId, m._max.createdAt]));

  const rows = clients.map((c) => {
    const last = lastBy.get(c.id);
    return { c, status: clientStatus(c, c.holdItems, last ? { createdAt: last } : null) };
  });
  const counts = Object.fromEntries(FILTERS.map((f) => [f, f === "全員" ? rows.length : rows.filter((r) => r.status === f).length]));
  const shown = filter === "全員" ? rows : rows.filter((r) => r.status === filter);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">相談者</h1>
        <p className="text-sm text-gray-600">一人ひとりの状況を、やりとりから整理しています。</p>
      </div>
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="名前・悩みで探す" className="input max-w-xs" />
        <button className="btn-secondary">検索</button>
      </form>
      <div className="flex flex-wrap gap-1">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={`/s/clients?f=${encodeURIComponent(f)}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full border px-3 py-1 text-xs ${filter === f ? "border-fill bg-fill text-on-fill" : "border-gray-300 bg-white"}`}
          >
            {f} {counts[f]}
          </Link>
        ))}
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="p-3">名前</th>
              <th>いまの悩み</th>
              <th>状態</th>
              <th className="pr-3">最後のやりとり</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {shown.map(({ c, status }) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="p-3">
                  <Link href={`/s/clients/${c.id}`} className="font-medium underline">
                    {c.name}さん
                  </Link>
                </td>
                <td className="max-w-xs truncate">{c.concern || "—"}</td>
                <td>
                  <span className={`badge ${statusColor[status]}`}>{status}</span>
                </td>
                <td className="pr-3">{c.messages[0] ? fmtDate(c.messages[0].createdAt) : "—"}</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={4} className="p-3 text-gray-500">
                  まだいません。「招待リンク」から相談者を招待できます。
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
