import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { logout } from "@/app/login/actions";

const NAV = [
  { href: "/s", label: "ホーム" },
  { href: "/s/queue", label: "確認待ち" },
  { href: "/s/works", label: "ワークの回答" },
  { href: "/s/clients", label: "相談者" },
  { href: "/s/events", label: "セッション・イベント" },
  { href: "/s/beliefs", label: "わたしの考え方" },
  { href: "/s/invites", label: "招待リンク" },
  { href: "/s/profile", label: "紹介ページ" },
  { href: "/s/logs", label: "承認の記録" },
  { href: "/account", label: "ID・パスワード" },
];

export default async function SupporterLayout({ children }: LayoutProps<"/s">) {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, pending, works] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.holdItem.count({ where: { salonId: me.salonId, status: "PENDING" } }),
    prisma.workEntry.count({ where: { salonId: me.salonId, reply: "" } }),
  ]);
  const badge: Record<string, number> = { "/s/queue": pending, "/s/works": works };

  return (
    <div className="flex min-h-full flex-1 flex-col md:flex-row">
      <aside className="border-b border-stone-200 bg-white md:w-56 md:border-b-0 md:border-r">
        <div className="p-4">
          <p className="text-xs text-stone-500">先生の画面</p>
          <p className="font-bold">{salon.name}</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:px-2">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="flex shrink-0 items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-stone-100"
            >
              {n.label}
              {(badge[n.href] ?? 0) > 0 && <span className="ml-2 badge bg-teal-700 text-white">{badge[n.href]}</span>}
            </Link>
          ))}
        </nav>
        <form action={logout} className="hidden p-4 md:block">
          <button className="text-xs text-stone-500 underline">ログアウト</button>
        </form>
      </aside>
      <main className="flex-1 space-y-6 p-4 md:p-8">
        {!aiEnabled() && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
            いまは仮のAIで下書きを作っています（本物のAIはまだつながっていません）。
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
