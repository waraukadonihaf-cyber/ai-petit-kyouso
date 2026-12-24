// サーバーで描画するたびに「いま」を基準にする画面のための小さな関数
export const DAY_MS = 24 * 60 * 60 * 1000;

export function now(): number {
  return Date.now();
}

export function daysAgo(days: number): Date {
  return new Date(now() - days * DAY_MS);
}

const JST_MS = 9 * 60 * 60 * 1000;

/** 何日前か。日本時間の日付で数える（きのうの23時は、きょうの1時から見て1日前） */
export function daysSince(d: Date, at = now()): number {
  const day = (ms: number) => Math.floor((ms + JST_MS) / DAY_MS);
  return Math.max(0, day(at) - day(d.getTime()));
}

/** 例：5分前、3時間前、きのう、12日前 */
export function agoLabel(d: Date, at = now()): string {
  const min = Math.max(0, Math.floor((at - d.getTime()) / 60000));
  if (min < 1) return "いま";
  if (min < 60) return `${min}分前`;
  if (min < 24 * 60) return `${Math.floor(min / 60)}時間前`;
  const days = daysSince(d, at);
  return days <= 1 ? "きのう" : `${days}日前`;
}

/** 例：12/24。今年でなければ 2025/12/24 */
export function dayLabel(d: Date, at = now()): string {
  const jst = new Date(d.getTime() + JST_MS);
  const year = jst.getUTCFullYear();
  const md = `${jst.getUTCMonth() + 1}/${jst.getUTCDate()}`;
  return year === new Date(at + JST_MS).getUTCFullYear() ? md : `${year}/${md}`;
}
