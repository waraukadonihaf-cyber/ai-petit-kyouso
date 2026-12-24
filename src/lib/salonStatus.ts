// 運営が見る、サロンごとの状況。相談の本文は読まない（名前と日時だけ使う）
import { jstDay } from "./platform";
import { DAY_MS } from "./time";

const HOUR = 60 * 60 * 1000;

/** 返事を1日以上待たせていたら、気にかける */
export const LONG_WAIT_MS = DAY_MS;
/** 10日以上書き込みがない人（先生の画面の「離れそう」と同じ日数） */
export const QUIET_DAYS = 10;

export type WaitingPerson = { name: string; count: number; since: number; label: string; long: boolean };
export type QuietPerson = { name: string; label: string };
export type SalonConcern = "urgent" | "wait" | "quiet";

export type SalonStatus = {
  id: string;
  name: string;
  supporterName: string;
  phase1HoldAll: boolean;
  showAiNote: boolean;
  clients: number;
  waitingCount: number; // 返事待ちの相談の数
  waiting: WaitingPerson[]; // 長く待っている順
  longestMs: number; // 待っている人がいなければ 0
  longestLabel: string;
  lastReplyAt: number | null;
  lastReplyLabel: string;
  quiet: QuietPerson[];
  concern: SalonConcern | null;
};

export type SalonSource = {
  id: string;
  name: string;
  supporterName: string;
  phase1HoldAll: boolean;
  showAiNote: boolean;
  clients: { id: string; name: string; createdAt: Date }[];
  pending: { clientId: string; createdAt: Date }[];
  unreadAlerts: number;
  lastReplyAt: Date | null;
};

/** 例：40分、3時間、2日と3時間 */
export function waitLabel(ms: number): string {
  if (ms < HOUR) return `${Math.max(1, Math.floor(ms / 60000))}分`;
  if (ms < DAY_MS) return `${Math.floor(ms / HOUR)}時間`;
  const days = Math.floor(ms / DAY_MS);
  const hours = Math.floor((ms % DAY_MS) / HOUR);
  return hours ? `${days}日と${hours}時間` : `${days}日`;
}

/** 例：今日 14:10、昨日、3日前（日本時間の日付で数える） */
export function sinceLabel(at: Date, now: number): string {
  const days = Math.round((Date.parse(jstDay(now)) - Date.parse(jstDay(at))) / DAY_MS);
  if (days <= 0) {
    return `今日 ${new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", hour: "numeric", minute: "2-digit" }).format(at)}`;
  }
  return days === 1 ? "昨日" : `${days}日前`;
}

/** lastWroteAt は、相談者ごとの最後の書き込み（相談かワークの回答） */
export function salonStatus(s: SalonSource, lastWroteAt: Map<string, Date>, now: number): SalonStatus {
  const waiting = s.clients
    .flatMap((c) => {
      const mine = s.pending.filter((p) => p.clientId === c.id);
      if (mine.length === 0) return [];
      const since = Math.min(...mine.map((p) => p.createdAt.getTime()));
      return [{ name: c.name, count: mine.length, since, label: waitLabel(now - since), long: now - since >= LONG_WAIT_MS }];
    })
    .sort((a, b) => a.since - b.since);

  // 返事を待っている人は、書き込みが止まっていて当然なので数えない
  const waitingIds = new Set(s.pending.map((p) => p.clientId));
  const quiet = s.clients
    .filter((c) => !waitingIds.has(c.id))
    .map((c) => ({ name: c.name, wrote: lastWroteAt.get(c.id), at: lastWroteAt.get(c.id) ?? c.createdAt }))
    .filter((c) => now - c.at.getTime() >= QUIET_DAYS * DAY_MS)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .map((c) => ({ name: c.name, label: c.wrote ? sinceLabel(c.wrote, now) : "まだ書き込みなし" }));

  const longestMs = waiting.length ? now - waiting[0].since : 0;
  const concern: SalonConcern | null =
    s.unreadAlerts > 0
      ? "urgent"
      : longestMs >= LONG_WAIT_MS
        ? "wait"
        : quiet.length > 0 && quiet.length * 2 >= s.clients.length // 相談者の半分以上
          ? "quiet"
          : null;

  return {
    id: s.id,
    name: s.name,
    supporterName: s.supporterName,
    phase1HoldAll: s.phase1HoldAll,
    showAiNote: s.showAiNote,
    clients: s.clients.length,
    waitingCount: s.pending.length,
    waiting,
    longestMs,
    longestLabel: waiting[0]?.label ?? "ー",
    lastReplyAt: s.lastReplyAt?.getTime() ?? null,
    lastReplyLabel: s.lastReplyAt ? sinceLabel(s.lastReplyAt, now) : "まだなし",
    quiet,
    concern,
  };
}

const RANK: Record<SalonConcern, number> = { urgent: 0, wait: 1, quiet: 2 };

/** 気にかけたい順：急ぎの相談 → 1日以上の待ち → 書き込みがない人が多い → そのほか */
export function byConcern(a: SalonStatus, b: SalonStatus): number {
  const rank = (s: SalonStatus) => (s.concern ? RANK[s.concern] : 3);
  return rank(a) - rank(b) || b.longestMs - a.longestMs || b.quiet.length - a.quiet.length;
}

export function concernText(s: Pick<SalonStatus, "concern" | "quiet">): string {
  if (s.concern === "urgent") return "急ぎの相談があります";
  if (s.concern === "wait") return "1日以上待っている人がいます";
  if (s.concern === "quiet") return `${QUIET_DAYS}日以上書き込みがない人が${s.quiet.length}人`;
  return "";
}

/** 運営が先生にLINEなどで送る文章。相談者の名前は入れない。送ることがなければ空 */
export function messageToSupporter(s: Pick<SalonStatus, "supporterName" | "concern" | "waitingCount" | "longestLabel" | "quiet">, url: string): string {
  const lines: string[] = [];
  if (s.concern === "urgent") lines.push("急ぎで見てほしい相談が届いています。");
  if (s.waitingCount > 0) lines.push(`返事を待っている相談が${s.waitingCount}件あります（いちばん長い方で${s.longestLabel}）。`);
  if (s.quiet.length > 0) lines.push(`${QUIET_DAYS}日以上書き込みがない方が${s.quiet.length}人います。`);
  if (lines.length === 0) return "";
  return [`${s.supporterName}、いつもありがとうございます。`, ...lines, "ご確認をお願いします。", url].join("\n");
}
