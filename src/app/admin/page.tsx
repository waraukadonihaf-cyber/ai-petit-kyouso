import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getSafety } from "@/lib/safety";
import { aiEnabled } from "@/lib/ai";
import { fmtDate } from "@/lib/labels";
import { tokenState } from "@/lib/tokens";
import { LinkForm } from "@/components/LinkForm";
import { logout } from "@/app/login/actions";
import {
  addOperator,
  createSalon,
  issueLinkFor,
  markNotificationsRead,
  revokeToken,
  saveSafety,
  updateSalonFlags,
} from "./actions";
import { startViewAs } from "./viewAs";

export default async function AdminPage() {
  const me = await requireRole("OPS");
  const [salons, staff, tokens, notifications, safety, people, viewLogs] = await Promise.all([
    prisma.salon.findMany({
      orderBy: { createdAt: "asc" },
      include: { _count: { select: { users: { where: { role: "CLIENT" } } } } },
    }),
    prisma.user.findMany({ where: { role: { in: ["OPS", "SUPPORTER"] } }, include: { salon: true }, orderBy: { createdAt: "asc" } }),
    prisma.loginToken.findMany({
      where: { purpose: "staff" },
      include: { user: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { salon: true } }),
    getSafety(),
    prisma.user.findMany({
      where: { role: { in: ["SUPPORTER", "CLIENT"] } },
      orderBy: [{ role: "desc" }, { createdAt: "asc" }],
    }),
    prisma.viewAsLog.findMany({ orderBy: { startedAt: "desc" }, take: 20, include: { ops: true, target: true } }),
  ]);
  const unread = notifications.filter((n) => !n.readAt).length;

  return (
    <main className="mx-auto w-full max-w-4xl space-y-8 p-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">運営の管理画面</h1>
          <p className="text-sm text-stone-500">{me.name} さん</p>
        </div>
        <form action={logout}>
          <button className="btn-secondary">ログアウト</button>
        </form>
      </header>

      {!aiEnabled() && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          いまは<strong>仮のAI</strong>で動いています。本物のAIにするには、サーバーの環境変数に ANTHROPIC_API_KEY を設定してください。
        </p>
      )}

      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">
            危ない相談の通知 {unread > 0 && <span className="badge bg-red-100 text-red-800">未読 {unread}</span>}
          </h2>
          {unread > 0 && (
            <form action={markNotificationsRead}>
              <button className="btn-secondary">すべて既読にする</button>
            </form>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="text-sm text-stone-500">まだありません。</p>
        ) : (
          <ul className="divide-y divide-stone-100 text-sm">
            {notifications.map((n) => (
              <li key={n.id} className="flex gap-3 py-2">
                <span className="w-24 shrink-0 text-stone-500">{fmtDate(n.createdAt)}</span>
                <span className={n.readAt ? "text-stone-500" : "font-medium"}>
                  {n.salon.name}：{n.summary}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-4">
        <h2 className="font-bold">サロン</h2>
        {salons.map((s) => (
          <form key={s.id} action={updateSalonFlags} className="space-y-2 rounded-lg border border-stone-200 p-3">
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
              <span className="text-xs text-stone-500">相談者 {s._count.users}人</span>
              <button className="btn-secondary">保存</button>
            </div>
          </form>
        ))}
        <details className="rounded-lg border border-dashed border-stone-300 p-3">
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

      <section className="card space-y-4">
        <h2 className="font-bold">ログインリンク（先生・運営）</h2>
        <LinkForm action={issueLinkFor} submitLabel="ログインリンクを発行">
          <div>
            <label className="label">だれのリンク？</label>
            <select name="userId" className="input">
              {staff.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}（{u.role === "OPS" ? "運営" : `先生・${u.salon?.name ?? ""}`}）
                </option>
              ))}
            </select>
          </div>
        </LinkForm>
        <details className="rounded-lg border border-dashed border-stone-300 p-3">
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
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-stone-500">
            <tr>
              <th className="py-1">相手</th>
              <th>作成</th>
              <th>期限</th>
              <th>状態</th>
              <th></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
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
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">先生・相談者の画面を見る</h2>
        <p className="text-sm text-stone-600">
          困ったときの確認用です。運営だけが使えて、<strong>見るだけ</strong>（送信や保存はできません）。だれがいつ誰の画面を見たかは下に記録されます。60分たつと自動で終わります。
        </p>
        {salons.map((s) => {
          const inSalon = people.filter((p) => p.salonId === s.id);
          return (
            <div key={s.id} className="space-y-2 rounded-lg border border-stone-200 p-3">
              <p className="text-sm font-medium">{s.name}</p>
              {inSalon.length === 0 && <p className="text-xs text-stone-500">まだだれもいません。</p>}
              <div className="flex flex-wrap gap-2">
                {inSalon.map((p) => (
                  <form key={p.id} action={startViewAs}>
                    <input type="hidden" name="userId" value={p.id} />
                    <button className="btn-secondary">
                      {p.name}さん
                      <span className="ml-1 text-xs text-stone-500">（{p.role === "SUPPORTER" ? "先生" : "相談者"}）の画面を見る</span>
                    </button>
                  </form>
                ))}
              </div>
            </div>
          );
        })}
        <details>
          <summary className="cursor-pointer text-sm font-medium">見た記録（最近20件）</summary>
          <table className="mt-2 w-full text-sm">
            <thead className="text-left text-xs text-stone-500">
              <tr>
                <th className="py-1">いつ</th>
                <th>運営</th>
                <th>だれの画面</th>
                <th>終了</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {viewLogs.map((l) => (
                <tr key={l.id}>
                  <td className="py-1">{fmtDate(l.startedAt)}</td>
                  <td>{l.ops.name}</td>
                  <td>{l.target.name}さん</td>
                  <td>{l.endedAt ? fmtDate(l.endedAt) : "—"}</td>
                </tr>
              ))}
              {viewLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-1 text-stone-500">まだありません。</td>
                </tr>
              )}
            </tbody>
          </table>
        </details>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">安全設定（すべてのサロン共通）</h2>
        <p className="text-sm text-stone-600">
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

      <section className="card space-y-2">
        <h2 className="font-bold">承認の記録（全サロン）</h2>
        <Link href="/api/export/approval-logs" className="btn-secondary">
          CSVをダウンロード（Excelで開けます）
        </Link>
      </section>
    </main>
  );
}
