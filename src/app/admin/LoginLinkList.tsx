"use client";

import { useState } from "react";
import type { Role } from "@prisma/client";
import { LinkForm } from "@/components/LinkForm";
import { issueLinkFor } from "./actions";

export type LinkPerson = {
  id: string;
  name: string;
  role: Role;
  salonName: string;
  loginId: string | null;
};

const ROLE_LABEL: Record<Role, string> = { CLIENT: "相談者", SUPPORTER: "先生", OPS: "運営" };
const TABS: (Role | "ALL")[] = ["ALL", "CLIENT", "SUPPORTER", "OPS"];
const FIRST = 20;

/** 運営・先生・相談者の一覧。名前で探して、その人のログインリンクを出し直す */
export function LoginLinkList({ people }: { people: LinkPerson[] }) {
  const [tab, setTab] = useState<Role | "ALL">("ALL");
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
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-full border px-4 py-2 text-sm font-bold ${
              tab === t ? "border-brand-700 bg-brand-700 text-white" : "border-gray-300 text-gray-700 hover:bg-brand-50"
            }`}
          >
            {t === "ALL" ? "全員" : ROLE_LABEL[t]} {t === "ALL" ? people.length : people.filter((p) => p.role === t).length}
          </button>
        ))}
      </div>
      <input
        type="search"
        aria-label="名前・サロン名・ログインIDで探す"
        placeholder="名前・サロン名・ログインIDで探す"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="input"
      />
      {found.length === 0 ? (
        <p className="text-sm text-gray-500">あてはまる人がいません。</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {shown.map((p) => (
            <li key={p.id} className="space-y-2 py-3">
              <div>
                <p className="font-bold">
                  {p.name} <span className="badge bg-brand-50 text-brand-700">{ROLE_LABEL[p.role]}</span>
                </p>
                <p className="break-all text-xs text-gray-600">
                  {p.salonName && `${p.salonName}・`}
                  {p.loginId ? `ログインID：${p.loginId}` : "ログインIDはまだ決めていません"}
                </p>
              </div>
              <LinkForm action={issueLinkFor} submitLabel="ログインリンクを出し直す" buttonClass="btn-secondary">
                <input type="hidden" name="userId" value={p.id} />
              </LinkForm>
            </li>
          ))}
        </ul>
      )}
      {shown.length < found.length && (
        <button type="button" className="btn-secondary" onClick={() => setShowAll(true)}>
          残り{found.length - shown.length}人も表示する
        </button>
      )}
    </div>
  );
}
