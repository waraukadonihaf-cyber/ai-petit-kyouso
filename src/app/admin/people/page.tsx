import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { adminPeople } from "@/lib/adminPeople";
import { fmtDate } from "@/lib/labels";
import { tokenState } from "@/lib/tokens";
import { LinkForm } from "@/components/LinkForm";
import { PanelButton } from "@/components/SidePanel";
import { addOperator, revokeToken } from "../actions";
import { PeopleList } from "./PeopleList";

export default async function AdminPeoplePage({ searchParams }: PageProps<"/admin/people">) {
  await requireRole("OPS");
  const { tab, role } = await searchParams;
  const links = tab === "links";

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">ログイン管理</h1>
        <PanelButton label="＋ 運営を追加" title="運営を追加する" buttonClass="btn-secondary px-4">
          <LinkForm action={addOperator} submitLabel="追加して、ログインリンクを出す">
            <label className="block">
              <span className="label">名前</span>
              <input name="name" required className="input" />
            </label>
          </LinkForm>
        </PanelButton>
      </div>
      <nav className="flex gap-6 border-b border-gray-200 text-sm font-bold">
        <Tab href="/admin/people" on={!links}>人の一覧</Tab>
        <Tab href="/admin/people?tab=links" on={links}>出したリンク</Tab>
      </nav>
      {links ? (
        <IssuedLinks />
      ) : (
        <PeopleList key={String(role)} people={await adminPeople()} initialTab={role === "SUPPORTER" || role === "CLIENT" ? role : "ALL"} />
      )}
    </>
  );
}

function Tab({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={`-mb-px border-b-2 pb-2.5 ${on ? "border-brand-600 text-brand-700" : "border-transparent text-gray-600"}`}>
      {children}
    </Link>
  );
}

async function IssuedLinks() {
  const tokens = await prisma.loginToken.findMany({
    where: { purpose: "staff" },
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  if (tokens.length === 0) return <p className="card text-sm text-gray-600">まだありません。</p>;
  return (
    <>
      <p className="text-sm text-gray-600">まちがえて送ったリンクは「止める」を押すと、使えなくなります。</p>
      <ul className="card divide-y divide-gray-100 p-0">
        {tokens.map((t) => {
          const state = tokenState(t);
          const active = state === "有効";
          return (
            <li key={t.id} className={`flex min-h-16 items-center gap-3 px-4 py-2.5 text-sm ${active ? "" : "text-gray-500"}`}>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{t.user?.name} さん</p>
                <p className="text-xs text-gray-600">
                  {fmtDate(t.createdAt)} に発行・{fmtDate(t.expiresAt)} まで
                </p>
              </div>
              <span className="text-xs font-bold">{active ? "使えます" : state}</span>
              {active && (
                <form action={revokeToken}>
                  <input type="hidden" name="id" value={t.id} />
                  <button className="btn-danger px-3.5 py-2 text-xs">止める</button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
