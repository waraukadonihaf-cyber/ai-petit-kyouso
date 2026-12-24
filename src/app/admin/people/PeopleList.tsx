"use client";

import { useRef, useState } from "react";
import type { Role } from "@prisma/client";
import { InitialFace } from "@/components/InitialFace";
import { SidePanel } from "@/components/SidePanel";
import { ROLE_LABEL } from "@/lib/roles";
import type { AdminPerson, LoginState } from "@/lib/adminPeople";
import { IDLE_DAYS, SORTS, lastUsedLabel, selectPeople, type PeopleFilter, type SortKey } from "@/lib/peopleSort";
import { IssueLink } from "./IssueLink";

const TABS: (Role | "ALL")[] = ["ALL", "SUPPORTER", "CLIENT", "OPS"];
const PER_PAGE = 50;
const COLS = "xl:grid xl:grid-cols-[1.35fr_1.35fr_.8fr_.85fr_1fr_1.3fr_6.5rem]";
const STATE: Record<LoginState, { dot: string; text: string; label: string }> = {
  ok: { dot: "bg-emerald-500", text: "text-gray-700", label: "登録ずみ" },
  sent: { dot: "bg-brand-500", text: "text-brand-700", label: "リンクを発行中" },
  none: { dot: "bg-amber-500", text: "text-amber-800", label: "まだ登録していない" },
};
const STATE_OPTIONS: [LoginState | "ALL", string][] = [["ALL", "すべて"], ["none", STATE.none.label], ["sent", STATE.sent.label], ["ok", STATE.ok.label]];
const SORT_OPTIONS = Object.entries(SORTS) as [SortKey, string][];

/** 運営・先生・相談者の一覧。しぼって並べ替え、その人のログインリンクを出す */
export function PeopleList({ people, initialTab }: { people: AdminPerson[]; initialTab: Role | "ALL" }) {
  const [filter, setFilter] = useState<PeopleFilter>({ role: initialTab, salonId: "", state: "ALL", query: "", sort: "new" });
  const [page, setPage] = useState(0);
  const [keepId, setKeepId] = useState(""); // リンクを出した人。状態が変わっても、リンクを見ている間に一覧から消さない
  const [sheet, setSheet] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const change = (part: Partial<PeopleFilter>) => {
    setFilter({ ...filter, ...part });
    setPage(0);
    setKeepId("");
  };
  const turn = (to: number) => {
    setPage(to);
    top.current?.scrollIntoView();
  };

  const salons = [...new Map(people.filter((p) => p.salonId).map((p) => [p.salonId, p.salonName]))].sort((a, b) => a[1].localeCompare(b[1], "ja"));
  const salonOptions: [string, string][] = [["", "すべて"], ...salons];
  const found = selectPeople(people, filter, keepId);
  const lastPage = Math.max(0, Math.ceil(found.length / PER_PAGE) - 1);
  const at = Math.min(page, lastPage);
  const shown = found.slice(at * PER_PAGE, (at + 1) * PER_PAGE);
  const narrowed = [salons.find(([id]) => id === filter.salonId)?.[1], filter.state !== "ALL" && STATE[filter.state].label].filter(Boolean);

  return (
    <>
      <div ref={top} className="flex scroll-mt-4 flex-col gap-3 xl:flex-row xl:items-center">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <Chip key={t} on={filter.role === t} onClick={() => change({ role: t })}>
              {t === "ALL" ? "全員" : ROLE_LABEL[t]} {t === "ALL" ? people.length : people.filter((p) => p.role === t).length}
            </Chip>
          ))}
        </div>
        <input
          type="search"
          aria-label="名前・サロン名・IDで探す"
          placeholder="名前・サロン名・IDで探す"
          value={filter.query}
          onChange={(e) => change({ query: e.target.value })}
          className="input xl:ml-auto xl:w-72"
        />
      </div>

      <div className="hidden items-center gap-2 xl:flex">
        <Pick label="サロン" value={filter.salonId} options={salonOptions} on={!!filter.salonId} onChange={(salonId) => change({ salonId })} />
        <Pick label="状態" value={filter.state} options={STATE_OPTIONS} on={filter.state !== "ALL"} onChange={(state) => change({ state })} />
        <span className="ml-auto" />
        <Pick label="並べ替え" value={filter.sort} options={SORT_OPTIONS} on={filter.sort !== "new"} onChange={(sort) => change({ sort })} />
      </div>
      <div className="flex items-center justify-between gap-3 text-sm xl:hidden">
        <span className="min-w-0 text-gray-600">{[`${found.length}人`, ...narrowed, SORTS[filter.sort]].join("・")}</span>
        <button type="button" className="btn-soft px-4 py-2" onClick={() => setSheet(true)}>
          しぼる・並べ替え
        </button>
      </div>

      {found.length === 0 ? (
        <p className="card text-sm text-gray-600">あてはまる人がいません。</p>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className={`hidden gap-3 border-b border-gray-200 bg-gray-50 px-4 py-1 text-xs font-bold text-gray-600 xl:items-center ${COLS}`}>
            <span>名前</span>
            <span>サロン</span>
            <span>ログインID</span>
            <SortHead label="追加した日" down="new" up="old" sort={filter.sort} onSort={(sort) => change({ sort })} />
            <SortHead label="最後に使った日" down="recent" up="idle" sort={filter.sort} onSort={(sort) => change({ sort })} />
            <span>ログインの状態</span>
          </div>
          <ul>
            {shown.map((p) => (
              <li key={p.id} className={`flex items-center gap-3 border-b border-gray-100 px-4 py-2.5 text-sm last:border-0 ${COLS}`}>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <InitialFace name={p.name} />
                  <div className="min-w-0">
                    <p className="truncate font-bold">
                      {p.name} <span className="ml-1 text-xs font-medium text-gray-600">{ROLE_LABEL[p.role]}</span>
                    </p>
                    <div className="text-xs text-gray-600 xl:hidden">
                      <p className="truncate">{[p.salonName, p.loginId && `ID：${p.loginId}`].filter(Boolean).join("・")}</p>
                      {p.state === "ok" ? (
                        <p>
                          最後に使った日：<LastUsed days={p.lastUsedDays} />
                        </p>
                      ) : (
                        <StateMark state={p.state} />
                      )}
                    </div>
                  </div>
                </div>
                <span className="hidden truncate text-gray-700 xl:block">{p.salonName || "ー"}</span>
                <span className="hidden truncate text-gray-700 xl:block">{p.loginId ?? "ー"}</span>
                <span className="hidden text-gray-700 xl:block">{p.createdLabel}</span>
                <span className="hidden text-gray-700 xl:block">
                  <LastUsed days={p.lastUsedDays} />
                </span>
                <span className="hidden xl:block">
                  <StateMark state={p.state} />
                </span>
                <IssueLink person={p} onIssue={() => setKeepId(p.id)} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {found.length > 0 && (
        <div className="flex min-h-11 items-center justify-between gap-3 text-sm text-gray-700">
          <span>
            {found.length}人のうち {at * PER_PAGE + 1}〜{at * PER_PAGE + shown.length}人目
          </span>
          {lastPage > 0 && (
            <span className="flex gap-2">
              <button type="button" className="btn-secondary px-4" disabled={at === 0} onClick={() => turn(at - 1)}>
                前へ
              </button>
              <button type="button" className="btn-secondary px-4" disabled={at === lastPage} onClick={() => turn(at + 1)}>
                次へ
              </button>
            </span>
          )}
        </div>
      )}

      {sheet && (
        <SidePanel label="しぼる・並べ替え" onClose={() => setSheet(false)}>
          <h2 className="pr-10 text-xl font-bold">しぼる・並べ替え</h2>
          <Chips title="並べ替え" value={filter.sort} options={SORT_OPTIONS} onChange={(sort) => change({ sort })} />
          <Chips title="状態" value={filter.state} options={STATE_OPTIONS} onChange={(state) => change({ state })} />
          <label className="block">
            <span className="mb-2 block text-sm font-bold">サロン</span>
            <select className="input" value={filter.salonId} onChange={(e) => change({ salonId: e.target.value })}>
              {salonOptions.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <form method="dialog">
            <button className="btn-primary w-full py-3.5 text-base">{found.length}人を見る</button>
          </form>
        </SidePanel>
      )}
    </>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`whitespace-nowrap rounded-full px-3 py-2 text-sm font-bold ${on ? "bg-fill text-on-fill" : "bg-gray-100 text-gray-700 hover:bg-brand-50"}`}
    >
      {children}
    </button>
  );
}

type Choice<T extends string> = { value: T; options: [T, string][]; onChange: (v: T) => void };

function Chips<T extends string>({ title, value, options, onChange }: { title: string } & Choice<T>) {
  return (
    <div role="group" aria-label={title}>
      <p className="mb-2 text-sm font-bold">{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <Chip key={v} on={v === value} onClick={() => onChange(v)}>
            {l}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function Pick<T extends string>({ label, value, options, on, onChange }: { label: string; on: boolean } & Choice<T>) {
  return (
    <label className={`flex items-center gap-2 rounded-lg border pl-3 text-sm focus-within:border-brand-600 ${on ? "border-brand-600 bg-brand-50 text-brand-700" : "border-gray-300 text-gray-800"}`}>
      <span className="whitespace-nowrap text-xs">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className={`max-w-56 cursor-pointer bg-transparent py-2 pr-2 focus:outline-none ${on ? "font-bold" : ""}`}>
        {options.map(([v, l]) => (
          <option key={v} value={v} className="bg-white font-normal text-gray-900">
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

/** 押すたびに、新しい順と古い順が入れかわる見出し */
function SortHead({ label, down, up, sort, onSort }: { label: string; down: SortKey; up: SortKey; sort: SortKey; onSort: (s: SortKey) => void }) {
  const next = sort === down ? up : down;
  return (
    <button
      type="button"
      onClick={() => onSort(next)}
      aria-label={`${label}：${SORTS[next]}に並べ替える`}
      className={`whitespace-nowrap py-1.5 text-left hover:text-brand-700 ${sort === down || sort === up ? "text-brand-700" : ""}`}
    >
      {label} {sort === down ? "↓" : sort === up ? "↑" : "↕"}
    </button>
  );
}

function LastUsed({ days }: { days: number | null }) {
  return <span className={days !== null && days >= IDLE_DAYS ? "font-bold text-amber-800" : ""}>{lastUsedLabel(days)}</span>;
}

function StateMark({ state }: { state: LoginState }) {
  const s = STATE[state];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-bold ${s.text}`}>
      <span className={`h-2 w-2 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}
