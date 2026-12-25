// 返事の早さの数え方。画面やDBに依存しないので試験しやすい。
import { DAY_MS } from "./time";

const HOUR = 60 * 60 * 1000;
/** これより少ないと、たまたまの数字になるので出さない */
export const ENOUGH = 5;

export type Asked = { createdAt: Date; resolvedAt: Date | null };

const BANDS: [number, string][] = [
  [1, "1時間"],
  [3, "3時間"],
  [6, "6時間"],
  [12, "半日"],
  [24, "1日"],
  [48, "2日"],
  [72, "3日"],
];

/**
 * 相談者に見せる、いつもの早さ（例：半日）。5件のうち4件が、この時間までに返っている。
 * 真ん中の値だと、半分の人は目安より長く待つことになるため。
 * まだ返していない相談も、いままで待った時間で数える。少ないときと、3日より長いときは null
 */
export function usualSpeed(asked: Asked[], at: number): { label: string; ms: number } | null {
  if (asked.filter((a) => a.resolvedAt).length < ENOUGH) return null;
  const waits = asked.map((a) => (a.resolvedAt?.getTime() ?? at) - a.createdAt.getTime()).sort((a, b) => a - b);
  const most = waits[Math.ceil(waits.length * 0.8) - 1];
  const band = BANDS.find(([h]) => most <= h * HOUR);
  return band ? { label: band[1], ms: band[0] * HOUR } : null;
}

/** 24時間以内に返せた割合。届いてまだ24時間たたず、返してもいない相談は数えない */
export function withinDayRate(asked: Asked[], at: number): number | null {
  const known = asked.filter((a) => a.resolvedAt || at - a.createdAt.getTime() >= DAY_MS);
  if (known.length < ENOUGH) return null;
  const quick = known.filter((a) => a.resolvedAt && a.resolvedAt.getTime() - a.createdAt.getTime() <= DAY_MS);
  return Math.round((quick.length / known.length) * 100);
}
