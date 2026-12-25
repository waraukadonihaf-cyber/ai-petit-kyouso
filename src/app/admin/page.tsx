import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { adminPeople } from "@/lib/adminPeople";
import { adminSalons } from "@/lib/adminSalons";
import { aiEnabled } from "@/lib/ai";
import { fmtDate } from "@/lib/labels";
import { unreadFromSupporters } from "@/lib/opsNotes";
import { ROLE_LABEL } from "@/lib/roles";
import { ConcernMark } from "@/components/ConcernMark";
import { Icon } from "@/components/Icons";
import { InitialFace } from "@/components/InitialFace";
import { IssueLink } from "./people/IssueLink";

const FIRST = 5;

export default async function AdminPage() {
  await requireRole("OPS");
  const [salons, people, unread, latest, replies] = await Promise.all([
    adminSalons(),
    adminPeople(),
    prisma.notification.count({ where: { readAt: null } }),
    prisma.notification.findFirst({ where: { readAt: null }, orderBy: { createdAt: "desc" }, include: { salon: true } }),
    unreadFromSupporters(),
  ]);
  const unregistered = people.filter((p) => !p.registered);
  // 急ぎの相談があるサロンは、上の青い枠で知らせている
  const concerned = salons.filter((s) => s.concern && s.concern !== "urgent");
  const count = (role: "SUPPORTER" | "CLIENT") => people.filter((p) => p.role === role).length;

  return (
    <>
      <section className="rounded-2xl bg-sky-glow p-6 text-white md:p-8">
        <h1 className="phrase text-2xl font-bold leading-snug md:text-3xl md:leading-snug">
          {unread > 0 ? `急いで見てほしい相談が、${unread}件あります。` : "いま、急ぎの通知はありません。"}
        </h1>
        {latest && (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-white p-3 text-sm text-gray-900 md:max-w-xl">
            <Icon name="bell" className="h-5 w-5 text-red-700" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{latest.salon.name}</p>
              <p className="text-gray-600">
                {latest.summary}（{fmtDate(latest.createdAt)}）
              </p>
            </div>
            <Link href="/admin/alerts" className="btn-primary px-4">見る</Link>
          </div>
        )}
      </section>

      {!aiEnabled() && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          いまは<strong>仮のAI</strong>で動いています。本物のAIにするには、サーバーの環境変数に ANTHROPIC_API_KEY を設定してください。
        </p>
      )}

      {replies.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">先生からの返事</h2>
          <ul className="card divide-y divide-gray-100 p-0">
            {replies.map((n) => (
              <li key={n.id} className="flex items-center gap-3 px-4 py-3">
                <InitialFace name={n.salon.supporterName} />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-bold">{n.salon.supporterName}</p>
                  <p className="truncate text-gray-600">{n.body}</p>
                </div>
                <Link href={`/admin/salons?open=${n.salonId}`} aria-label={`${n.salon.supporterName}の返事を見る`} className="btn-secondary px-4">見る</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {concerned.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">気にかけたいサロン</h2>
          <ul className="card divide-y divide-gray-100 p-0">
            {concerned.slice(0, FIRST).map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                <InitialFace name={s.supporterName} />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-bold">{s.name}</p>
                  <ConcernMark salon={s} />
                </div>
                <Link href={`/admin/salons?open=${s.id}`} aria-label={`${s.name}を見る`} className="btn-secondary px-4">見る</Link>
              </li>
            ))}
          </ul>
          {concerned.length > FIRST && (
            <Link href="/admin/salons" className="inline-block py-1 text-sm font-bold text-brand-700 underline">
              ほか{concerned.length - FIRST}サロンを見る
            </Link>
          )}
        </section>
      )}

      {unregistered.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">まだログインの登録が終わっていない人</h2>
          <ul className="card divide-y divide-gray-100 p-0">
            {unregistered.slice(0, FIRST).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <InitialFace name={p.name} />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-bold">{p.name}</p>
                  <p className="text-xs text-gray-600">
                    {[ROLE_LABEL[p.role], p.salonName].filter(Boolean).join("・")}
                    {p.state === "sent" && <span className="font-bold text-brand-700">・リンクを発行中</span>}
                  </p>
                </div>
                <IssueLink person={p} />
              </li>
            ))}
          </ul>
          {unregistered.length > FIRST && (
            <Link href="/admin/people" className="inline-block py-1 text-sm font-bold text-brand-700 underline">
              ほか{unregistered.length - FIRST}人を見る
            </Link>
          )}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-bold">サロンのようす</h2>
        <div className="grid grid-cols-3 gap-3">
          <Stat href="/admin/salons" label="サロン" value={`${salons.length}`} />
          <Stat href="/admin/people?role=SUPPORTER" label="先生" value={`${count("SUPPORTER")}名`} />
          <Stat href="/admin/clients" label="相談者" value={`${count("CLIENT")}名`} />
        </div>
      </section>
    </>
  );
}

function Stat({ href, label, value }: { href: string; label: string; value: string }) {
  return (
    <Link href={href} className="card flex items-end justify-between hover:bg-brand-50">
      <span>
        <span className="block text-xs text-gray-600">{label}</span>
        <span className="block text-2xl font-bold">{value}</span>
      </span>
      <Icon name="next" className="mb-1.5 h-4 w-4 text-gray-400" />
    </Link>
  );
}
