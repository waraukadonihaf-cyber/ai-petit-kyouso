import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import { tokenState } from "@/lib/tokens";
import { LinkForm } from "@/components/LinkForm";
import { createInvite, revokeInvite } from "./actions";

export default async function InvitesPage() {
  const me = await requireSalonUser("SUPPORTER");
  const invites = await prisma.loginToken.findMany({
    where: { salonId: me.salonId, purpose: "invite" },
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">招待リンク</h1>
        <p className="text-sm text-gray-600">
          相談者さん1人につき1つ作って、LINEやメールで送ってください。開くと、名前・ログインID・パスワードを順番に決めて登録できます。
        </p>
      </div>
      <section className="card">
        <LinkForm action={createInvite} submitLabel="招待リンクを作る">
          <div>
            <label className="label">だれに送るか（自分用のメモ・任意）</label>
            <input name="label" className="input max-w-sm" placeholder="例：インスタから来たAさん" />
          </div>
        </LinkForm>
      </section>
      <section className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="p-3">メモ</th>
              <th>作成</th>
              <th>状態</th>
              <th>登録した人</th>
              <th></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {invites.map((t) => {
              const state = tokenState(t);
              return (
                <tr key={t.id}>
                  <td className="p-3">{t.label || "—"}</td>
                  <td>{fmtDate(t.createdAt)}</td>
                  <td>{state}</td>
                  <td>{t.user?.name ?? "—"}</td>
                  <td className="pr-3 text-right">
                    {state === "有効" && (
                      <form action={revokeInvite}>
                        <input type="hidden" name="id" value={t.id} />
                        <button className="text-xs text-red-700 underline">無効にする</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
            {invites.length === 0 && (
              <tr>
                <td colSpan={5} className="p-3 text-gray-500">まだ作っていません。</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
