import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { autonomyLabel } from "@/lib/labels";
import { daysAgo } from "@/lib/time";
import { addBelief, saveStyle, updateBelief } from "./actions";


export default async function BeliefsPage() {
  const me = await requireSalonUser("SUPPORTER");
  const since = daysAgo(30);
  const [salon, beliefs, recentHolds, unregistered] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.belief.findMany({ where: { salonId: me.salonId }, orderBy: [{ active: "desc" }, { createdAt: "asc" }] }),
    prisma.holdItem.findMany({ where: { salonId: me.salonId, createdAt: { gte: since } }, select: { beliefsUsed: true } }),
    prisma.holdItem.groupBy({
      by: ["topic"],
      where: { salonId: me.salonId, reason: "NEW_BELIEF", createdAt: { gte: since } },
      _count: { _all: true },
      orderBy: { _count: { topic: "desc" } },
      take: 10,
    }),
  ]);
  const usage = new Map<string, number>();
  for (const h of recentHolds) for (const t of h.beliefsUsed) usage.set(t, (usage.get(t) ?? 0) + 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">分身に教える考え方</h1>
        <p className="text-sm text-gray-600">ここに登録したことだけを元に、分身があなたの言葉で下書きを作ります。相談者には見えません。</p>
        <Link href="/s/ideas" className="text-sm text-brand-700 underline">
          相談者に見せるもの（先生の考え方）はこちら
        </Link>
      </div>

      <section className="card space-y-2">
        <h2 className="font-bold">相談が来ているのに、まだ登録がない話題（30日）</h2>
        {unregistered.length === 0 ? (
          <p className="text-sm text-gray-500">いまはありません。</p>
        ) : (
          <ul className="flex flex-wrap gap-2 text-sm">
            {unregistered.map((u) => (
              <li key={u.topic} className="badge bg-amber-100 text-amber-800">
                {u.topic}（{u._count._all}件）
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-gray-500">登録されるまでは、分身は「考え方の追加」としてあなたへ回します。</p>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">考え方を登録する</h2>
        <form action={addBelief} className="space-y-2">
          <BeliefFields phase1={salon.phase1HoldAll} />
          <button className="btn-primary">登録する</button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="font-bold">登録した考え方（{beliefs.length}件）</h2>
        {beliefs.map((b) => (
          <details key={b.id} className={`card ${b.active ? "" : "opacity-60"}`}>
            <summary className="cursor-pointer">
              <span className="font-medium">{b.title}</span>
              <span className="ml-2 text-sm text-gray-600">{b.summary}</span>
              <span className="ml-2 text-xs text-gray-500">
                ・30日で{usage.get(b.title) ?? 0}回使用・任せ方 {autonomyLabel[b.autonomy]}
                {!b.active && "・停止中"}
              </span>
            </summary>
            <form action={updateBelief} className="mt-3 space-y-2">
              <input type="hidden" name="id" value={b.id} />
              <BeliefFields phase1={salon.phase1HoldAll} title={b.title} summary={b.summary} body={b.body} autonomy={b.autonomy} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="active" defaultChecked={b.active} />
                この考え方を使う
              </label>
              <button className="btn-secondary">保存</button>
            </form>
          </details>
        ))}
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">言葉づかいと毎日の発信</h2>
        <form action={saveStyle} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">よく使う言葉</label>
            <input name="wordsUse" defaultValue={salon.wordsUse} className="input" placeholder="「話してくれてありがとう」「一緒にやってみよう」" />
          </div>
          <div>
            <label className="label">使わない言葉</label>
            <input name="wordsAvoid" defaultValue={salon.wordsAvoid} className="input" placeholder="「我慢しましょう」「あなたが悪い」" />
          </div>
          <div>
            <label className="label">相談者の呼び方（〇〇に名前が入ります）</label>
            <input name="howToCall" defaultValue={salon.howToCall} className="input" />
          </div>
          <div>
            <label className="label">今日のことば（相談者のホームに出ます）</label>
            <input name="dailyWord" defaultValue={salon.dailyWord} className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">今日のワーク</label>
            <textarea name="dailyWork" rows={2} defaultValue={salon.dailyWork} className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">個別セッションに誘うときの文</label>
            <textarea name="sessionInviteText" rows={2} defaultValue={salon.sessionInviteText} className="input" />
          </div>
          <div>
            <button className="btn-secondary">保存</button>
          </div>
        </form>
      </section>

      <section className="card space-y-1 text-sm">
        <h2 className="font-bold">分身が答えないこと（運営が設定）</h2>
        <p>身の危険・暴力 → すぐあなたへ。相談者には専門窓口の案内を表示します。</p>
        <p>体調・服薬・診断 → 医療機関をすすめます。</p>
        <p>離婚・親権などの法的判断 → 専門家をすすめます。</p>
      </section>
    </div>
  );
}

function BeliefFields({
  phase1,
  title = "",
  summary = "",
  body = "",
  autonomy = 2,
}: {
  phase1: boolean;
  title?: string;
  summary?: string;
  body?: string;
  autonomy?: number;
}) {
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <label className="label">考え方の名前</label>
          <input name="title" required defaultValue={title} className="input" placeholder="まず自分の土台を整える" />
        </div>
        <div>
          <label className="label">一言で</label>
          <input name="summary" defaultValue={summary} className="input" placeholder="相手を変える前に、自分の立ち位置を決める。" />
        </div>
      </div>
      <div>
        <label className="label">詳しい説明・よく話す例（ここが多いほど、分身があなたらしく話せます）</label>
        <textarea name="body" rows={4} defaultValue={body} className="input" />
      </div>
      <div>
        <label className="label">分身への任せ方</label>
        <select name="autonomy" defaultValue={phase1 && autonomy === 3 ? 2 : autonomy} className="input max-w-xs">
          <option value={1}>{autonomyLabel[1]}</option>
          <option value={2}>{autonomyLabel[2]}</option>
          <option value={3} disabled={phase1}>
            {autonomyLabel[3]}
            {phase1 ? "（全件確認の期間中は選べません）" : ""}
          </option>
        </select>
      </div>
    </>
  );
}
