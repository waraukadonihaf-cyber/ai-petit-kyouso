import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { supporterNav } from "@/lib/supporterNav";
import { BottomNav } from "@/components/BottomNav";
import { SideNav } from "@/components/SideNav";
import { logout } from "@/app/login/actions";

// ホーム画面に追加したとき、先生の画面が開くようにする（iPhoneの通知に必要）
export const metadata: Metadata = {
  manifest: "/sensei.webmanifest",
  appleWebApp: { capable: true, title: "先生の画面", statusBarStyle: "default" },
  icons: { apple: "/icons/sensei-180.png" },
};

export default async function SupporterLayout({ children }: LayoutProps<"/s">) {
  const me = await requireSalonUser("SUPPORTER");
  const [salon, nav] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    supporterNav(me.salonId),
  ]);

  return (
    <div className="theme-staff flex flex-1 flex-col bg-canvas text-gray-900 md:flex-row">
      <aside className="hidden w-60 shrink-0 border-r border-gray-200 px-3 py-6 md:block">
        <div className="px-3 pb-5">
          <p className="text-xs text-gray-500">先生の画面</p>
          <p className="text-lg font-bold">{salon.name}</p>
        </div>
        <SideNav items={nav.items} />
        <form action={logout} className="px-3 pt-6">
          <button className="text-xs text-gray-500 underline">ログアウト</button>
        </form>
      </aside>
      <main className="min-w-0 flex-1 space-y-6 p-4 pb-28 md:p-8">
        {!aiEnabled() && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
            いまは仮のAIで下書きを作っています（本物のAIはまだつながっていません）。
          </p>
        )}
        {children}
      </main>
      <BottomNav
        className="md:hidden"
        items={[
          { href: "/s", label: "ホーム", icon: "home" },
          { href: "/s/queue", label: "返す", icon: "chat", badge: nav.pending + nav.works, also: ["/s/works"] },
          { href: "/s/clients", label: "相談者", icon: "people" },
          { href: "/s/events", label: "予定", icon: "calendar" },
          { href: "/s/menu", label: "メニュー", icon: "menu", also: nav.menu.map((n) => n.href) },
        ]}
      />
    </div>
  );
}
