import { requireRole } from "@/lib/auth";
import { SideNav } from "@/components/SideNav";
import { logout } from "@/app/login/actions";

/** スマホ用の「メニュー」。下のメニューに入りきらない画面はここから開く */
export default async function AdminMenuPage() {
  const me = await requireRole("OPS");
  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">メニュー</h1>
        <p className="text-sm text-gray-600">{me.name} さん</p>
      </div>
      <SideNav
        items={[
          { href: "/admin/people", label: "ログイン管理", icon: "link" },
          { href: "/admin/safety", label: "安全設定", icon: "shield" },
          { href: "/admin/logs", label: "承認の記録", icon: "file" },
          { href: "/admin/account", label: "自分のID・パスワード", icon: "people" },
        ]}
      />
      <form action={logout}>
        <button className="btn-secondary w-full">ログアウト</button>
      </form>
    </>
  );
}
