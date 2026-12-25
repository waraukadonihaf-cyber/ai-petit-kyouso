"use client";

import { useState } from "react";
import { ConcernMark } from "@/components/ConcernMark";
import { Icon } from "@/components/Icons";
import { InitialFace } from "@/components/InitialFace";
import { SidePanel } from "@/components/SidePanel";
import { QUIET_DAYS, byConcern, type SalonStatus } from "@/lib/salonStatus";
import { SalonPanel, type SalonCare } from "./SalonPanel";

const COLS = "lg:grid lg:grid-cols-[2.5fr_0.9fr_1.4fr_1.2fr_1.3fr_1rem]";

type SortKey = "concern" | "waiting" | "longest" | "reply" | "quiet";
const SORTS: Record<SortKey, { label: string; compare: (a: SalonStatus, b: SalonStatus) => number }> = {
  concern: { label: "気にかけたい順", compare: byConcern },
  waiting: { label: "返事待ちが多い順", compare: (a, b) => b.waitingCount - a.waitingCount },
  longest: { label: "長く待っている順", compare: (a, b) => b.longestMs - a.longestMs },
  reply: { label: "先生の返事が古い順", compare: (a, b) => (a.lastReplyAt ?? Number.MAX_SAFE_INTEGER) - (b.lastReplyAt ?? Number.MAX_SAFE_INTEGER) },
  quiet: { label: "書き込みがない人が多い順", compare: (a, b) => b.quiet.length - a.quiet.length },
};
const HEADS: { key: SortKey; label: string }[] = [
  { key: "waiting", label: "返事待ち" },
  { key: "longest", label: "いちばん長い待ち" },
  { key: "reply", label: "先生の最後の返事" },
  { key: "quiet", label: "書き込みがない人" },
];

/** サロンごとの状況の一覧。押すと、待っている人と設定が出る */
export function SalonList({ salons, care, initialOpen, queueUrl }: { salons: SalonStatus[]; care: Record<string, SalonCare>; initialOpen: string | null; queueUrl: string }) {
  const [onlyConcern, setOnlyConcern] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("concern");
  const [openId, setOpenId] = useState(initialOpen);

  const q = query.trim().toLowerCase();
  const shown = salons
    .filter((s) => (!onlyConcern || s.concern) && (!q || [s.name, s.supporterName].some((v) => v.toLowerCase().includes(q))))
    .sort(SORTS[sort].compare);
  const open = salons.find((s) => s.id === openId);

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {[false, true].map((only) => (
            <button
              key={String(only)}
              type="button"
              aria-pressed={onlyConcern === only}
              onClick={() => setOnlyConcern(only)}
              className={`whitespace-nowrap rounded-full px-3 py-2 text-sm font-bold ${onlyConcern === only ? "bg-fill text-on-fill" : "bg-gray-100 text-gray-700 hover:bg-brand-50"}`}
            >
              {only ? `気にかけたい ${salons.filter((s) => s.concern).length}` : `すべて ${salons.length}`}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="サロン名・先生の名前で探す"
          placeholder="サロン名・先生の名前で探す"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="input lg:ml-auto lg:w-72"
        />
      </div>
      <div className="flex items-center justify-between gap-3 text-sm text-gray-600">
        <span>{shown.length}サロン</span>
        <label className="flex items-center gap-2">
          <span className="text-xs">並べ替え</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="input w-auto py-2 text-gray-900">
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {shown.length === 0 ? (
        <p className="card text-sm text-gray-600">{onlyConcern && !q ? "いま、気にかけたいサロンはありません。" : "あてはまるサロンがありません。"}</p>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className={`hidden gap-3 border-b border-gray-200 bg-gray-50 px-4 py-2.5 text-xs font-bold text-gray-600 ${COLS}`}>
            <span>サロン</span>
            {HEADS.map((h) => (
              <button
                key={h.key}
                type="button"
                aria-label={`${SORTS[h.key].label}に並べる`}
                aria-pressed={sort === h.key}
                onClick={() => setSort(sort === h.key ? "concern" : h.key)}
                className={`whitespace-nowrap text-left font-bold ${sort === h.key ? "text-brand-700" : "hover:text-gray-900"}`}
              >
                {h.label} {sort === h.key ? "↓" : "↕"}
              </button>
            ))}
          </div>
          <ul>
            {shown.map((s) => (
              <li key={s.id} className="border-b border-gray-100 last:border-0">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setOpenId(s.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm hover:bg-brand-50 ${COLS}`}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <InitialFace name={s.supporterName} />
                    <span className="min-w-0 space-y-0.5">
                      <span className="block truncate font-bold">{s.name}</span>
                      <span className="block truncate text-xs text-gray-600">
                        {s.supporterName}・相談者 {s.clients}人
                      </span>
                      <ConcernMark salon={s} />
                      <span className="block text-xs text-gray-700 lg:hidden">
                        {s.waitingCount ? `返事待ち ${s.waitingCount}件（最長 ${s.longestLabel}）` : "返事待ちなし"}
                      </span>
                      {s.quiet.length > 0 && <span className="block text-xs text-gray-700 lg:hidden">書き込みがない人 {s.quiet.length}人</span>}
                    </span>
                  </span>
                  <span className={`hidden lg:block ${s.waitingCount ? "font-bold" : "text-gray-500"}`}>{s.waitingCount ? `${s.waitingCount}件` : "なし"}</span>
                  <span className={`hidden lg:block ${s.waiting[0]?.long ? "font-bold text-amber-800" : s.waitingCount ? "" : "text-gray-500"}`}>{s.longestLabel}</span>
                  <span className={`hidden lg:block ${s.lastReplyAt ? "" : "text-gray-500"}`}>{s.lastReplyLabel}</span>
                  <span className={`hidden lg:block ${s.quiet.length ? "" : "text-gray-500"}`}>{s.quiet.length ? `${s.quiet.length}人` : "なし"}</span>
                  <Icon name="next" className="h-4 w-4 text-gray-400" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-gray-600">「書き込みがない人」は、{QUIET_DAYS}日以上書き込みをしていない相談者の数です。返事を待っている人は入りません。</p>
      {open && (
        <SidePanel label={open.name} onClose={() => setOpenId(null)}>
          <SalonPanel salon={open} care={care[open.id]} queueUrl={queueUrl} onSaved={() => setOpenId(null)} />
        </SidePanel>
      )}
    </>
  );
}
