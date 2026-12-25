"use client";

import { useState } from "react";
import { findByName } from "@/lib/findByName";
import { Icon } from "@/components/Icons";
import { ToneFace } from "@/components/ToneFace";

export type Person = { id: string; name: string };

/** 探す前に出しておく人数と、探したときに出す人数。people は、最近やりとりした順で渡す */
const RECENT = 3;
const FOUND_MAX = 6;

/** 個別セッションの相手を選ぶ。名前で探せて、選んだら1行にたたむ */
export function PersonPicker({ people, value, onChange }: { people: Person[]; value: string; onChange: (id: string) => void }) {
  const [word, setWord] = useState("");
  const chosen = people.find((p) => p.id === value);
  const found = findByName(people, word);
  const shown = found.slice(0, word.trim() ? FOUND_MAX : RECENT);
  const pick = (id: string) => {
    onChange(id);
    setWord("");
  };

  if (chosen) {
    return (
      <div>
        <p className="label">だれと</p>
        <div className="flex items-center gap-3 rounded-xl border border-brand-600 bg-brand-50 p-3 ring-1 ring-brand-600">
          <ToneFace name={chosen.name} tone="ok" size="sm" />
          <span className="min-w-0 flex-1 break-words font-bold">{chosen.name}さん</span>
          <button type="button" className="min-h-11 shrink-0 px-2 text-sm font-bold text-brand-700 underline" onClick={() => onChange("")}>
            変える
          </button>
        </div>
      </div>
    );
  }
  return (
    <div role="group" aria-label="だれと" className="space-y-2">
      <label className="label mb-0" htmlFor="ev-who">
        だれと
      </label>
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-gray-500" />
        <input
          id="ev-who"
          type="search"
          autoComplete="off"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          onKeyDown={(e) => {
            // 変換を決めるEnterや、探している途中のEnterで、フォームを送らない
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            if (word.trim() && found.length === 1) pick(found[0].id);
          }}
          placeholder="名前で探す"
          className="input pl-10!"
        />
      </div>
      {shown.length === 0 ? (
        <p className="py-2 text-sm text-gray-600" role="status">
          見つかりませんでした。
        </p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
          {shown.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => pick(p.id)} className="flex min-h-14 w-full items-center gap-3 px-3.5 py-2 text-left font-bold">
                <ToneFace name={p.name} tone="ok" size="sm" />
                <span className="min-w-0 flex-1 break-words">{p.name}さん</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {found.length > shown.length && <p className="text-xs text-gray-600">ほか{found.length - shown.length}人は、名前で探せます。</p>}
    </div>
  );
}
