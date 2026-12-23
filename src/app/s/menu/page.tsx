import { requireSalonUser } from "@/lib/auth";
import { supporterNav } from "@/lib/supporterNav";
import { SideNav } from "@/components/SideNav";
import { logout } from "@/app/login/actions";

/** スマホ用の「メニュー」。下のメニューに入りきらない画面はここから開く */
export default async function MenuPage() {
  const me = await requireSalonUser("SUPPORTER");
  const { items } = await supporterNav(me.salonId);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">メニュー</h1>
      <SideNav items={items} />
      <form action={logout}>
        <button className="btn-secondary w-full">ログアウト</button>
      </form>
    </div>
  );
}
