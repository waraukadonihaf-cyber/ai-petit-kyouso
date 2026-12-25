import { requireSalonUser } from "@/lib/auth";
import { supporterNav, type MenuEntry } from "@/lib/supporterNav";
import { Icon } from "@/components/Icons";
import { Row, RowList } from "@/components/RowList";
import { logout } from "@/app/login/actions";

/** スマホ用の「メニュー」。下のメニューに入りきらない画面はここから開く */
export default async function MenuPage() {
  const me = await requireSalonUser("SUPPORTER");
  const { menu } = await supporterNav(me.salonId);
  const groups: { heading?: string; items: MenuEntry[] }[] = [];
  for (const m of menu) {
    if (m.heading || !groups.length) groups.push({ heading: m.heading, items: [] });
    groups[groups.length - 1].items.push(m);
  }
  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-2xl font-bold">メニュー</h1>
      {groups.map((g) => (
        <section key={g.items[0].href}>
          {g.heading && <h2 className="mb-1.5 text-xs font-bold text-gray-600">{g.heading}</h2>}
          <RowList>
            {g.items.map((m) => (
              <Row key={m.href} href={m.href} mark={<Icon name={m.icon} className="h-5 w-5 text-brand-700" />} title={m.label} note={m.note} />
            ))}
          </RowList>
        </section>
      ))}
      <form action={logout} className="text-center">
        <button className="p-2 text-sm text-gray-600 underline">ログアウト</button>
      </form>
    </div>
  );
}
