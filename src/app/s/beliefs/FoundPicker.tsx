"use client";

import { useState, useTransition } from "react";
import type { FoundBelief } from "@/lib/ai/teach";
import { BottomBar } from "@/components/BottomBar";
import { addBeliefs } from "./actions";

type Item = FoundBelief & { on: boolean };

/** 資料から見つけた考え方のうち、教えるものを先生がえらぶ。言葉も直せる */
export function FoundPicker({ name, found, ideaId, note, onBack }: { name: string; found: FoundBelief[]; ideaId?: string; note?: string; onBack: () => void }) {
  const [items, setItems] = useState<Item[]>(() => found.map((f) => ({ ...f, on: true })));
  const [pending, start] = useTransition();
  const picked = items.filter((f) => f.on && f.title.trim());
  const edit = (i: number, p: Partial<Item>) => setItems(items.map((f, n) => (n === i ? { ...f, ...p } : f)));
  return (
    <div className="space-y-4">
      <p className="break-all text-sm">
        <b>{name}</b>から、{items.length}つ見つけました。
      </p>
      <p className="phrase text-sm leading-relaxed text-gray-700">教えたいものだけ選んでください。「言葉を直す」で、先生の言い方に直せます。</p>
      {note && <p className="phrase rounded-lg bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">{note}</p>}
      <ul className="space-y-3">
        {items.map((f, i) => (
          <li key={i} className={`rounded-xl p-4 ${f.on ? "border-2 border-fill bg-brand-50" : "border-2 border-gray-200"}`}>
            <label className="flex cursor-pointer gap-3">
              <input type="checkbox" checked={f.on} onChange={(e) => edit(i, { on: e.target.checked })} className="mt-1 h-5 w-5 shrink-0 accent-brand-600" />
              <span className="min-w-0 flex-1">
                <span className="phrase block break-words font-bold">{f.title}</span>
                <span className="phrase mt-1 block break-words text-sm leading-relaxed text-gray-700">
                  {f.summary}
                  {f.page > 0 && `（${f.page}ページ）`}
                </span>
              </span>
            </label>
            <details className="mt-1 pl-8">
              <summary className="flex min-h-10 cursor-pointer items-center text-sm font-bold text-brand-700">言葉を直す</summary>
              <div className="space-y-2">
                <input aria-label="考え方の名前" maxLength={100} value={f.title} onChange={(e) => edit(i, { title: e.target.value })} className="input font-bold" />
                <textarea aria-label="一言で" rows={2} maxLength={300} value={f.summary} onChange={(e) => edit(i, { summary: e.target.value })} className="input" />
                <textarea aria-label="よく話す例" rows={5} maxLength={2000} value={f.body} onChange={(e) => edit(i, { body: e.target.value })} className="input leading-relaxed" />
              </div>
            </details>
          </li>
        ))}
      </ul>
      <BottomBar tall>
        <button type="button" className="btn-primary h-13 w-full text-base" disabled={picked.length === 0 || pending} onClick={() => start(() => addBeliefs(picked.map(({ title, summary, body }) => ({ title, summary, body })), ideaId))}>
          {pending ? "教えています…" : `えらんだ${picked.length}つを教える`}
        </button>
        <button type="button" className="min-h-10 w-full text-sm font-bold text-brand-700" onClick={onBack}>
          別の資料をえらぶ
        </button>
      </BottomBar>
    </div>
  );
}
