"use client";

import { useState } from "react";
import type { Role } from "@prisma/client";
import { InitialFace } from "@/components/InitialFace";
import { ROLE_LABEL } from "@/lib/roles";
import type { AdminPerson, LoginState } from "@/lib/adminPeople";
import { IssueLink } from "./IssueLink";

const TABS: (Role | "ALL")[] = ["ALL", "SUPPORTER", "CLIENT", "OPS"];
const FIRST = 50;
const COLS = "lg:grid lg:grid-cols-[1.5fr_1.4fr_1fr_1.3fr_7.5rem]";
const STATE: Record<LoginState, { dot: string; text: string; label: string }> = {
  ok: { dot: "bg-emerald-500", text: "text-gray-700", label: "登録ずみ" },
  sent: { dot: "bg-brand-500", text: "text-brand-700", label: "リンクを発行中" },
  none: { dot: "bg-amber-500", text: "text-amber-800", label: "まだ登録していない" },
};

/** 運営・先生・相談者の一覧。名前で探して、その人のログインリンクを出す */
export function PeopleList({ people, initialTab }: { people: AdminPerson[]; initialTab: Role | "ALL" }) {
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const q = query.trim().toLowerCase();
  const found = people.filter(
    (p) =>
      (tab === "ALL" || p.role === tab) &&
      (!q || [p.name, p.salonName, p.loginId ?? ""].some((v) => v.toLowerCase().includes(q))),
  );
  const shown = showAll ? found : found.slice(0, FIRST);

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
              className={`whitespace-nowrap rounded-full px-3 py-2 text-sm font-bold ${tab === t ? "bg-fill text-on-fill" : "bg-gray-100 text-gray-700 hover:bg-brand-50"}`}
            >
              {t === "ALL" ? "全員" : ROLE_LABEL[t]} {t === "ALL" ? people.length : people.filter((p) => p.role === t).length}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="名前・サロン名・IDで探す"
          placeholder="名前・サロン名・IDで探す"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="input lg:ml-auto lg:w-72"
        />
      </div>
      {found.length === 0 ? (
        <p className="card text-sm text-gray-600">あてはまる人がいません。</p>
      ) : (
        <div className="card overflow-hidden p-0">
          <div aria-hidden className={`hidden gap-3 border-b border-gray-200 bg-gray-50 px-4 py-2.5 text-xs font-bold text-gray-600 ${COLS}`}>
            <span>名前</span>
            <span>サロン</span>
            <span>ログインID</span>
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
                    <p className="truncate text-xs text-gray-600 lg:hidden">{[p.salonName, p.loginId && `ID：${p.loginId}`].filter(Boolean).join("・")}</p>
                    <span className="lg:hidden">
                      <StateMark state={p.state} />
                    </span>
                  </div>
                </div>
                <span className="hidden truncate text-gray-700 lg:block">{p.salonName || "ー"}</span>
                <span className="hidden truncate text-gray-700 lg:block">{p.loginId ?? "ー"}</span>
                <span className="hidden lg:block">
                  <StateMark state={p.state} />
                </span>
                <IssueLink person={p} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {shown.length < found.length && (
        <button type="button" className="btn-secondary" onClick={() => setShowAll(true)}>
          残り{found.length - shown.length}人も表示する
        </button>
      )}
    </>
  );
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
