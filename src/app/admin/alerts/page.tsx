import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import { markNotificationsRead } from "../actions";

export default async function AdminAlertsPage() {
  await requireRole("OPS");
  const [notifications, unread] = await Promise.all([
    prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { salon: true } }),
    prisma.notification.count({ where: { readAt: null } }),
  ]);
  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">危ない相談の通知</h1>
        {unread > 0 && (
          <form action={markNotificationsRead}>
            <button className="btn-secondary px-4">すべて既読にする</button>
          </form>
        )}
      </div>
      {notifications.length === 0 ? (
        <p className="card text-sm text-gray-600">まだありません。</p>
      ) : (
        <ul className="card divide-y divide-gray-100 p-0">
          {notifications.map((n) => (
            <li key={n.id} className={`flex items-center gap-3 px-4 py-3 text-sm ${n.readAt ? "text-gray-600" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{n.salon.name}</p>
                <p>{n.summary}</p>
                <p className="text-xs text-gray-600">{fmtDate(n.createdAt)}</p>
              </div>
              {!n.readAt && <span className="badge bg-red-100 text-red-800">未読</span>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
