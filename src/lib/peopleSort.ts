import type { Role } from "@prisma/client";
import type { AdminPerson, LoginState } from "./adminPeople";

export const SORTS = {
  new: "追加が新しい順",
  old: "追加が古い順",
  idle: "しばらく使っていない順",
  recent: "最近使った順",
  salon: "サロンごと",
} as const;
export type SortKey = keyof typeof SORTS;

export type PeopleFilter = { role: Role | "ALL"; salonId: string; state: LoginState | "ALL"; query: string; sort: SortKey };

export const IDLE_DAYS = 30; // これ以上使っていなければ目立たせる

export function lastUsedLabel(days: number | null): string {
  if (days === null) return "ー";
  return days === 0 ? "今日" : days === 1 ? "昨日" : `${days}日前`;
}

/** 使った記録がない人は、どちら向きの並べ替えでも最後にする */
function byLastUsed(a: AdminPerson, b: AdminPerson, direction: 1 | -1): number {
  if (a.lastUsedAt === null || b.lastUsedAt === null) return Number(a.lastUsedAt === null) - Number(b.lastUsedAt === null);
  return (a.lastUsedAt - b.lastUsedAt) * direction;
}

const COMPARE: Record<SortKey, (a: AdminPerson, b: AdminPerson) => number> = {
  new: () => 0,
  old: (a, b) => a.createdAt - b.createdAt,
  idle: (a, b) => byLastUsed(a, b, 1),
  recent: (a, b) => byLastUsed(a, b, -1),
  // 運営（サロンなし）は最後。同じ名前のサロンが混ざらないように、idでも分ける
  salon: (a, b) => Number(!a.salonId) - Number(!b.salonId) || a.salonName.localeCompare(b.salonName, "ja") || a.salonId.localeCompare(b.salonId),
};

/** しぼって並べ替える。同じ順位の中では、追加が新しい順。keepId の人は、状態が変わっても一覧に残す */
export function selectPeople(people: AdminPerson[], f: PeopleFilter, keepId = ""): AdminPerson[] {
  const q = f.query.trim().toLowerCase();
  return people
    .filter(
      (p) =>
        (f.role === "ALL" || p.role === f.role) &&
        (!f.salonId || p.salonId === f.salonId) &&
        (f.state === "ALL" || p.state === f.state || p.id === keepId) &&
        (!q || [p.name, p.salonName, p.loginId ?? ""].some((v) => v.toLowerCase().includes(q))),
    )
    .sort((a, b) => COMPARE[f.sort](a, b) || b.createdAt - a.createdAt);
}
