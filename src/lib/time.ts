// サーバーで描画するたびに「いま」を基準にする画面のための小さな関数
export const DAY_MS = 24 * 60 * 60 * 1000;

export function now(): number {
  return Date.now();
}

export function daysAgo(days: number): Date {
  return new Date(now() - days * DAY_MS);
}
