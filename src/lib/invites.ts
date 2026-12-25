import { jstDay } from "./platform";

const DAY = 24 * 60 * 60 * 1000;

export const INVITE_DAYS = 14;
export const SOON_DAYS = 3; // 残りがこの日数以下なら目立たせる
export const LABEL_MAX = 60;
export const MEMO_MAX = 500;

export const INVITE_GROUPS = { waiting: "まだ登録していない", done: "登録ずみ", stopped: "止めた" } as const;
export type InviteGroup = keyof typeof INVITE_GROUPS;

export const INVITE_SORTS = { due: "期限が近い順", late: "期限が遠い順", new: "作ったのが新しい順", old: "作ったのが古い順", name: "名前の順", nameBack: "名前の逆順" } as const;
export type InviteSort = keyof typeof INVITE_SORTS;

export type Invite = {
  id: string;
  label: string;
  memo: string;
  group: InviteGroup;
  daysLeft: number; // 0 は今日まで、マイナスは期限切れ
  createdAt: number;
  expiresAt: number;
  createdLabel: string;
  untilLabel: string;
  client: { id: string; name: string } | null; // 登録した人
};

/** 「1月8日まで」と案内できるように、14日後の日本時間の終わりを期限にする */
export function inviteExpiry(now = Date.now()): Date {
  return new Date(`${jstDay(now + INVITE_DAYS * DAY)}T23:59:59+09:00`);
}

export function inviteGroup(t: { usedAt: Date | null; revokedAt: Date | null }): InviteGroup {
  return t.usedAt ? "done" : t.revokedAt ? "stopped" : "waiting";
}

export function inviteDaysLeft(expiresAt: Date, now = Date.now()): number {
  if (expiresAt.getTime() <= now) return -1;
  return Math.round((Date.parse(jstDay(expiresAt)) - Date.parse(jstDay(now))) / DAY);
}

export function inviteStatus(i: Pick<Invite, "group" | "daysLeft" | "client">): { text: string; tone: "over" | "soon" | "ok" | "quiet" } {
  if (i.group === "done") return { text: i.client ? `${i.client.name}さんが登録しました` : "登録しました", tone: "quiet" };
  if (i.group === "stopped") return { text: "止めました", tone: "quiet" };
  if (i.daysLeft < 0) return { text: "期限が切れました", tone: "over" };
  return { text: i.daysLeft === 0 ? "今日まで" : `あと${i.daysLeft}日`, tone: i.daysLeft <= SOON_DAYS ? "soon" : "ok" };
}

/** 期限で並べられるのは、まだ登録していない人だけ */
export function sortsFor(group: InviteGroup): InviteSort[] {
  return group === "waiting" ? ["due", "late", "new", "old", "name", "nameBack"] : ["new", "old", "name", "nameBack"];
}

/** 名前なしは、どちら向きでも最後 */
function byName(a: Invite, b: Invite, direction: 1 | -1): number {
  return Number(!a.label) - Number(!b.label) || a.label.localeCompare(b.label, "ja") * direction;
}

const COMPARE: Record<InviteSort, (a: Invite, b: Invite) => number> = {
  due: (a, b) => a.expiresAt - b.expiresAt,
  late: (a, b) => b.expiresAt - a.expiresAt,
  new: () => 0,
  old: (a, b) => a.createdAt - b.createdAt,
  name: (a, b) => byName(a, b, 1),
  nameBack: (a, b) => byName(a, b, -1),
};

/** 全角・半角、大文字・小文字、ひらがな・カタカナのちがいをそろえる */
function plain(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

/** 送る相手・メモ・登録した人の名前で探す。空白で区切ると、全部を含むものだけ */
export function searchInvites(invites: Invite[], query: string): Invite[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return invites.filter((i) => {
    const text = plain([i.label, i.memo, i.client?.name ?? ""].join("\n"));
    return words.every((w) => text.includes(w));
  });
}

export function selectInvites(invites: Invite[], group: InviteGroup, sort: InviteSort): Invite[] {
  return invites.filter((i) => i.group === group).sort((a, b) => COMPARE[sort](a, b) || b.createdAt - a.createdAt);
}

/** 相手に送る文。送る相手の欄は先生の覚え書きなので、入れない */
export function inviteMessage(salonName: string, until: string): string {
  return `こんにちは。${salonName}の登録リンクをお送りします。${until}まで使えます。`;
}
