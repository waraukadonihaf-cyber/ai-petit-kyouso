import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getSafety } from "@/lib/safety";
import { aiEnabled } from "@/lib/ai";
import { fmtDate } from "@/lib/labels";
import { tokenState } from "@/lib/tokens";
import { LinkForm } from "@/components/LinkForm";
import { Icon, type IconName } from "@/components/Icons";
import { logout } from "@/app/login/actions";
import { LoginLinkList } from "./LoginLinkList";
import {
  addOperator,
  createSalon,
  markNotificationsRead,
  revokeToken,
  saveSafety,
  updateSalonFlags,
} from "./actions";

const MENU: { href: string; label: string; icon: IconName }[] = [
  { href: "#alerts", label: "通知", icon: "bell" },
  { href: "#links", label: "ログイン・パスワード", icon: "link" },
  { href: "#salons", label: "サロン", icon: "people" },
  { href: "#safety", label: "安全設定", icon: "shield" },
  { href: "#export", label: "承認の記録", icon: "file" },
];

export default async function AdminPage() {
  const me = await requireRole("OPS");
  const [salons, people, tokens, notifications, safety] = await Promise.all([
    prisma.salon.findMany({
      orderBy: { createdAt: "asc" },
      include: { _count: { select: { users: { where: { role: "CLIENT" } } } } },
    }),
    prisma.user.findMany({ include: { salon: true }, orderBy: [{ role: "asc" }, { createdAt: "asc" }] }),
    prisma.loginToken.findMany({
      where: { purpose: "staff" },
      include: { user: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { salon: true } }),
    getSafety(),
  ]);
  const unread = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="theme-staff flex flex-1 flex-col bg-canvas text-gray-900 md:flex-row">
      <aside className="border-b border-gray-200 md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="px-4 py-4 md:sticky md:top-0 md:px-3 md:py-6">
          <div className="md:px-3 md:pb-5">
            <p className="text-xs text-gray-500">運営の管理画面</p>
            <p className="text-lg font-bold">{me.name} さん</p>
          </div>
          <nav className="-mx-4 mt-2 flex gap-1 overflow-x-auto px-4 md:mx-0 md:mt-0 md:flex-col md:px-0">
            {MENU.map((m) => (
              <a key={m.href} href={m.href} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold text-gray-800 hover:bg-brand-50 hover:text-brand-700">
                <Icon name={m.icon} className="h-4 w-4 text-brand-700" />
                {m.label}
                {m.href === "#alerts" && unread > 0 && <span className="badge bg-red-100 text-red-800">{unread}</span>}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex items-center gap-4 text-xs text-gray-600 md:mt-6 md:px-3">
            <Link href="/account" className="underline">ID・パスワード</Link>
            <form action={logout}>
              <button className="underline">ログアウト</button>
            </form>
          </div>
        </div>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 space-y-6 p-4 md:p-8">
      <section className="rounded-2xl bg-sky-glow p-6 text-white md:p-8">
        <h1 className="phrase text-2xl font-bold leading-snug md:text-3xl md:leading-snug">
          {unread > 0 ? `急いで見てほしい相談が、${unread}件あります。` : "いま、急ぎの通知はありません。"}
        </h1>
        {unread > 0 && (
          <a href="#alerts" className="btn mt-4 bg-white text-brand-700 hover:bg-brand-50">
            通知を見る
          </a>
        )}
      </section>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="サロン" value={`${salons.length}`} />
        <Stat label="先生" value={`${people.filter((u) => u.role === "SUPPORTER").length}名`} />
        <Stat label="相談者" value={`${salons.reduce((n, s) => n + s._count.users, 0)}名`} />
      </div>

      {!aiEnabled() && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          いまは<strong>仮のAI</strong>で動いています。本物のAIにするには、サーバーの環境変数に ANTHROPIC_API_KEY を設定してください。
        </p>
      )}

      <section id="alerts" className="card scroll-mt-4 space-y-3 md:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">
            危ない相談の通知 {unread > 0 && <span className="badge bg-red-100 text-red-800">未読 {unread}</span>}
          </h2>
          {unread > 0 && (
            <form action={markNotificationsRead}>
              <button className="btn-secondary">すべて既読にする</button>
            </form>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="text-sm text-gray-500">まだありません。</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {notifications.map((n) => (
              <li key={n.id} className="flex gap-3 py-2">
                <span className="w-24 shrink-0 text-gray-500">{fmtDate(n.createdAt)}</span>
                <span className={n.readAt ? "text-gray-500" : "font-medium"}>
                  {n.salon.name}：{n.summary}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="links" className="card scroll-mt-4 space-y-4 md:p-6">
        <h2 className="text-lg font-bold">ログインリンク・パスワードの再設定</h2>
        <p className="text-sm text-gray-600">
          パスワードやIDを忘れた人のリンクを出して、LINEなどで本人に送ってください。開くとログインして、新しいパスワードを決める画面になります。リンクを開いた人はその人としてログインするので、本人以外には送らないでください。
        </p>
        <LoginLinkList
          people={people.map((u) => ({ id: u.id, name: u.name, role: u.role, salonName: u.salon?.name ?? "", loginId: u.loginId }))}
        />
        <details className="rounded-lg border border-dashed border-gray-300 p-3">
          <summary className="cursor-pointer text-sm font-medium">＋ 運営を追加する</summary>
          <div className="mt-3">
            <LinkForm action={addOperator} submitLabel="追加して、ログインリンクを発行">
              <div>
                <label className="label">名前</label>
                <input name="name" required className="input" />
              </div>
            </LinkForm>
          </div>
        </details>
        <details className="rounded-lg border border-dashed border-gray-300 p-3">
          <summary className="cursor-pointer text-sm font-medium">これまでに出したリンク（無効にする）</summary>
          <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead className="text-left text-xs text-gray-500">
              <tr>
                <th className="py-1">相手</th>
                <th>作成</th>
                <th>期限</th>
                <th>状態</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tokens.map((t) => {
                const state = tokenState(t);
                return (
                  <tr key={t.id}>
                    <td className="py-1">{t.user?.name}</td>
                    <td>{fmtDate(t.createdAt)}</td>
                    <td>{fmtDate(t.expiresAt)}</td>
                    <td>{state}</td>
                    <td className="text-right">
                      {state === "有効" && (
                        <form action={revokeToken}>
                          <input type="hidden" name="id" value={t.id} />
                          <button className="text-xs text-red-700 underline">無効にする</button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </details>
      </section>

      <section id="salons" className="card scroll-mt-4 space-y-4 md:p-6">
        <h2 className="text-lg font-bold">サロン</h2>
        {salons.map((s) => (
          <form key={s.id} action={updateSalonFlags} className="space-y-2 rounded-lg border border-gray-200 p-3">
            <input type="hidden" name="salonId" value={s.id} />
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="label">サロン名</label>
                <input name="name" defaultValue={s.name} className="input" />
              </div>
              <div>
                <label className="label">返信元として見せる名前</label>
                <input name="supporterName" defaultValue={s.supporterName} className="input" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="phase1HoldAll" defaultChecked={s.phase1HoldAll} />
              全件を先生が確認する（フェーズ1。外すと、先生が「自動で送る」にした考え方だけ自動で返信します）
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="showAiNote" defaultChecked={s.showAiNote} />
              相談者に「AIの補助あり」と表示する
            </label>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">相談者 {s._count.users}人</span>
              <button className="btn-secondary">保存</button>
            </div>
          </form>
        ))}
        <details className="rounded-lg border border-dashed border-gray-300 p-3">
          <summary className="cursor-pointer text-sm font-medium">＋ 新しいサロン（先生）を作る</summary>
          <div className="mt-3">
            <LinkForm action={createSalon} submitLabel="作って、先生のログインリンクを発行">
              <div className="grid gap-2 sm:grid-cols-3">
                <div>
                  <label className="label">サロン名</label>
                  <input name="salonName" required className="input" placeholder="はるか先生のサロン" />
                </div>
                <div>
                  <label className="label">返信元として見せる名前</label>
                  <input name="supporterName" required className="input" placeholder="はるか先生" />
                </div>
                <div>
                  <label className="label">先生ご本人の名前（任意）</label>
                  <input name="personName" className="input" placeholder="山田はるか" />
                </div>
              </div>
            </LinkForm>
          </div>
        </details>
      </section>

      <section id="safety" className="card scroll-mt-4 space-y-3 md:p-6">
        <h2 className="text-lg font-bold">安全設定（すべてのサロン共通）</h2>
        <p className="text-sm text-gray-600">
          ここにある言葉が相談に含まれると、AIより先に「要注意」と判断し、相談者に案内文をすぐ表示して、この画面に通知します。先生はこの設定を変えられません。
        </p>
        <form action={saveSafety} className="space-y-3">
          <div>
            <label className="label">要注意の言葉（1行に1つ）</label>
            <textarea name="keywords" rows={8} defaultValue={safety.keywords.join("\n")} className="input font-mono" />
          </div>
          <div>
            <label className="label">相談者に表示する案内文</label>
            <textarea name="helpMessage" rows={6} defaultValue={safety.helpMessage} className="input" />
          </div>
          <button className="btn-primary">保存</button>
        </form>
      </section>

      <section id="export" className="card scroll-mt-4 space-y-2 md:p-6">
        <h2 className="text-lg font-bold">承認の記録（全サロン）</h2>
        <Link href="/api/export/approval-logs" className="btn-secondary">
          CSVをダウンロード（Excelで開けます）
        </Link>
      </section>
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
