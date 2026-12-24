import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { BottomNav } from "@/components/BottomNav";
import { InitialFace } from "@/components/InitialFace";
import { SideNav } from "@/components/SideNav";
import { logout } from "@/app/login/actions";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const me = await requireRole("OPS");
  const unread = await prisma.notification.count({ where: { readAt: null } });

  return (
    <div className="theme-staff flex flex-1 flex-col bg-canvas text-gray-900 md:flex-row">
      <aside className="hidden w-60 shrink-0 border-r border-gray-200 md:block">
        <div className="sticky top-0 flex h-dvh flex-col overflow-y-auto px-3 py-6">
          <p className="px-3 pb-5 text-lg font-bold">運営の管理画面</p>
          <SideNav
            items={[
              { href: "/admin", label: "ホーム", icon: "home" },
              { href: "/admin/alerts", label: "通知", icon: "bell", badge: unread, urgent: true },
              { href: "/admin/salons", label: "サロン", icon: "chat" },
              { href: "/admin/clients", label: "相談者", icon: "people" },
              { href: "/admin/people", label: "ログイン管理", icon: "link" },
              { href: "/admin/safety", label: "安全設定", icon: "shield", heading: "設定と記録" },
              { href: "/admin/logs", label: "承認の記録", icon: "file" },
            ]}
          />
          <div className="mt-auto pt-6">
            <div className="flex items-center gap-3 border-t border-gray-200 px-3 pt-4">
              <InitialFace name={me.name} />
              <div className="min-w-0 space-y-1 text-xs text-gray-600">
                <p className="truncate text-sm font-bold text-gray-900">{me.name} さん</p>
                <Link href="/account" className="block underline">自分のID・パスワード</Link>
                <form action={logout}>
                  <button className="underline">ログアウト</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 pb-28 md:p-8">
        <div className="mx-auto max-w-5xl space-y-5">{children}</div>
      </main>
      <BottomNav
        className="md:hidden"
        items={[
          { href: "/admin", label: "ホーム", icon: "home" },
          { href: "/admin/alerts", label: "通知", icon: "bell", badge: unread, urgent: true },
          { href: "/admin/salons", label: "サロン", icon: "chat" },
          { href: "/admin/clients", label: "相談者", icon: "people" },
          { href: "/admin/menu", label: "メニュー", icon: "menu" },
        ]}
      />
    </div>
  );
}
