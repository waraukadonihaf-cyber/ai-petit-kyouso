import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { agoLabel } from "@/lib/time";
import { clientStatus, statusColor, type ClientStatus } from "@/lib/clientStatus";
import { Icon } from "@/components/Icons";
import { InitialFace } from "@/components/InitialFace";
import { Row, RowList } from "@/components/RowList";

const FILTERS: (ClientStatus | "全員")[] = ["全員", "要注意", "直接話したい", "返信待ち", "離れそう", "新しく入った"];

/** 上に出す順 */
const ORDER: ClientStatus[] = ["要注意", "直接話したい", "返信待ち", "離れそう", "新しく入った", "いつも通り"];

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
    return { c, status: clientStatus(c, c.holdItems, last ? { createdAt: last } : null), lastAt: c.messages[0]?.createdAt ?? null };
  });
  rows.sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (b.lastAt?.getTime() ?? 0) - (a.lastAt?.getTime() ?? 0));
  const counts = Object.fromEntries(FILTERS.map((f) => [f, f === "全員" ? rows.length : rows.filter((r) => r.status === f).length]));
  const shown = filter === "全員" ? rows : rows.filter((r) => r.status === filter);

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">相談者</h1>
        <Link href="/s/invites" className="btn-soft px-4">
          <Icon name="link" className="h-4 w-4" />
          招待する
        </Link>
      </div>
      <form>
        <input type="search" name="q" defaultValue={q} placeholder="名前・悩みで探す" aria-label="名前・悩みで探す" enterKeyHint="search" className="input" />
      </form>
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.filter((f) => f === "全員" || f === filter || counts[f] > 0).map((f) => (
          <Link
            key={f}
            href={`/s/clients?f=${encodeURIComponent(f)}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full border px-3 py-2 text-xs font-bold ${filter === f ? "border-fill bg-fill text-on-fill" : "border-gray-300 bg-white"}`}
          >
            {f} {counts[f]}
          </Link>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="card text-sm text-gray-600">
          {q ? "見つかりませんでした。" : filter !== "全員" ? "いまはいません。" : "まだいません。「招待する」から相談者を招待できます。"}
        </p>
      ) : (
        <RowList>
          {shown.map(({ c, status, lastAt }) => (
            <Row
              key={c.id}
              href={`/s/clients/${c.id}`}
              mark={<InitialFace name={c.name} big />}
              title={`${c.name}さん`}
              note={c.concern || undefined}
              end={
                <span className="shrink-0 text-right">
                  <span className={`badge ${statusColor[status]}`}>{status}</span>
                  <span className="mt-1 block text-xs text-gray-600">{lastAt ? agoLabel(lastAt) : "まだやりとりなし"}</span>
                </span>
              }
            />
          ))}
        </RowList>
      )}
    </div>
  );
}
