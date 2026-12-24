// 運営が見る、相談者ひとりずつの様子。相談の本文や気持ちの記録は読まない（名前と日時だけ使う）
import { fmtDate } from "./labels";
import { lastUsedLabel } from "./peopleSort";
import { LONG_WAIT_MS, sinceLabel, waitLabel } from "./salonStatus";
import { DAY_MS, dayLabel, daysSince } from "./time";

/** これ以上アプリを開いていなければ気にかける */
export const UNUSED_DAYS = 10;
/** 対応ずみの危険な相談を、一覧に残しておく日数 */
const HANDLED_DAYS = 14;
const PANEL_ALERTS = 5;

export type ClientConcern = "danger" | "wait" | "unused";
export type DangerRecord = { label: string; handled: string | null }; // handled：対応までの時間。まだなら null

export type ClientWatch = {
  id: string;
  name: string;
  salonId: string;
  salonName: string;
  supporterName: string;
  concerns: ClientConcern[]; // あてはまるもの全部。先頭がいちばん急ぐもの
  dangers: DangerRecord[]; // まだ対応していないものが先、そのあと新しい順
  handledDay: string | null; // 最近の危険な相談に対応ずみなら、その相談の日付
  waitMs: number; // 待っていなければ 0
  waitLabel: string;
  usedAt: number | null;
  usedLabel: string;
  wroteLabel: string;
  joinedLabel: string;
  supporterPath: string; // 先生に見てもらう画面
};

export type ClientSource = {
  id: string;
  name: string;
  createdAt: Date;
  lastUsedAt: Date | null;
  salonId: string;
  salonName: string;
  supporterName: string;
  /** 返事待ちの相談と、危険な相談 */
  holds: { id: string; danger: boolean; pending: boolean; createdAt: Date; resolvedAt: Date | null }[];
  lastWroteAt: Date | null;
};

export function clientWatch(c: ClientSource, now: number): ClientWatch {
  const oldest = (a: { createdAt: Date }, b: { createdAt: Date }) => a.createdAt.getTime() - b.createdAt.getTime();
  const waiting = c.holds.filter((h) => h.pending).sort(oldest);
  const dangers = c.holds.filter((h) => h.danger).sort((a, b) => Number(b.pending) - Number(a.pending) || oldest(b, a));
  const urgent = waiting.find((h) => h.danger);
  const waitMs = waiting.length ? Math.max(1, now - waiting[0].createdAt.getTime()) : 0;

  const concerns: ClientConcern[] = [];
  if (urgent) concerns.push("danger");
  if (waitMs >= LONG_WAIT_MS) concerns.push("wait");
  // 一度も使っていない人は、追加した日から数える
  if (daysSince(c.lastUsedAt ?? c.createdAt, now) >= UNUSED_DAYS) concerns.push("unused");

  const latest = dangers[0];
  const target = urgent ?? waiting[0];
  return {
    id: c.id,
    name: c.name,
    salonId: c.salonId,
    salonName: c.salonName,
    supporterName: c.supporterName,
    concerns,
    dangers: dangers.slice(0, PANEL_ALERTS).map((h) => ({
      label: fmtDate(h.createdAt),
      handled: h.pending ? null : waitLabel((h.resolvedAt ?? h.createdAt).getTime() - h.createdAt.getTime()),
    })),
    handledDay: latest && !latest.pending && now - latest.createdAt.getTime() < HANDLED_DAYS * DAY_MS ? dayLabel(latest.createdAt, now) : null,
    waitMs,
    waitLabel: waitMs ? waitLabel(waitMs) : "なし",
    usedAt: c.lastUsedAt?.getTime() ?? null,
    usedLabel: c.lastUsedAt ? lastUsedLabel(daysSince(c.lastUsedAt, now)) : "まだ使っていない",
    wroteLabel: c.lastWroteAt ? sinceLabel(c.lastWroteAt, now) : "まだなし",
    joinedLabel: dayLabel(c.createdAt, now),
    supporterPath: target ? `/s/queue?id=${target.id}` : `/s/clients/${c.id}`,
  };
}

const RANK: Record<ClientConcern, number> = { danger: 0, wait: 1, unused: 2 };
const usedFirst = (c: ClientWatch) => c.usedAt ?? 0; // 一度も使っていない人は、いちばん古いとみなす

/** 気にかけたい順：危険な相談 → 1日以上の待ち → 使っていない → そのほか。同じ中では、長く待っている人、使っていない人が先 */
function byConcern(a: ClientWatch, b: ClientWatch): number {
  const rank = (c: ClientWatch) => (c.concerns.length ? RANK[c.concerns[0]] : 3);
  return rank(a) - rank(b) || b.waitMs - a.waitMs || usedFirst(a) - usedFirst(b);
}

export const CLIENT_SORTS = {
  concern: "気にかけたい順",
  wait: "長く待っている順",
  unused: "しばらく使っていない順",
  salon: "サロンごと",
} as const;
export type ClientSort = keyof typeof CLIENT_SORTS;

const COMPARE: Record<ClientSort, (a: ClientWatch, b: ClientWatch) => number> = {
  concern: () => 0,
  wait: (a, b) => b.waitMs - a.waitMs,
  unused: (a, b) => usedFirst(a) - usedFirst(b),
  salon: (a, b) => a.salonName.localeCompare(b.salonName, "ja") || a.salonId.localeCompare(b.salonId),
};

export type ClientFilter = { concern: ClientConcern | "ALL"; salonId: string; query: string; sort: ClientSort };

/** しぼって並べ替える。同じ順位の中では、気にかけたい順 */
export function selectClients(clients: ClientWatch[], f: ClientFilter): ClientWatch[] {
  const q = f.query.trim().toLowerCase();
  return clients
    .filter(
      (c) =>
        (f.concern === "ALL" || c.concerns.includes(f.concern)) &&
        (!f.salonId || c.salonId === f.salonId) &&
        (!q || c.name.toLowerCase().includes(q)),
    )
    .sort((a, b) => COMPARE[f.sort](a, b) || byConcern(a, b));
}

/** 運営が先生にLINEなどで送る文章。相談者の名前は入れず、リンクの先で見てもらう。送ることがなければ空 */
export function messageAboutClient(c: ClientWatch, baseUrl: string): string {
  const lines: string[] = [];
  if (c.concerns.includes("danger")) lines.push("急ぎで見てほしい相談が届いています。");
  if (c.waitMs > 0) lines.push(`返事を${c.waitLabel}待っている方がいます。`);
  else if (c.concerns.includes("unused")) lines.push(`${UNUSED_DAYS}日以上アプリを開いていない方がいます。様子を気にかけていただけますか。`);
  if (lines.length === 0) return "";
  return [`${c.supporterName}、いつもありがとうございます。`, ...lines, "こちらからご確認をお願いします。", baseUrl + c.supporterPath].join("\n");
}
