"use client";

import { useState } from "react";
import { Icon } from "@/components/Icons";
import { createCategory } from "./actions";

type Category = { id: string; name: string };

/** カテゴリーを1つ選ぶ。もう一度押すと外れる。その場で新しく作ることもできる */
export function CategoryPicker({ categories, value, onChange }: { categories: Category[]; value: string | null; onChange: (id: string | null) => void }) {
  const [list, setList] = useState(categories);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function add() {
    if (!name.trim()) return;
    const made = await createCategory(name).catch(() => null);
    if (!made) return setError("作れませんでした。カテゴリーは20こまでです。");
    setList((l) => (l.some((c) => c.id === made.id) ? l : [...l, made]));
    onChange(made.id);
    setAdding(false);
    setName("");
    setError("");
  }

  return (
    <section className="border-t border-gray-200 pt-4">
      <h2 className="text-sm font-bold">
        カテゴリー<span className="ml-1 text-xs font-normal text-gray-600">（なくても大丈夫）</span>
      </h2>
      <div className="mt-2 flex flex-wrap gap-2 text-sm font-bold">
        {list.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === value}
            onClick={() => onChange(c.id === value ? null : c.id)}
            className={`rounded-full px-4 py-2.5 ${c.id === value ? "bg-fill text-on-fill" : "bg-brand-100 text-brand-800"}`}
          >
            {c.name}
          </button>
        ))}
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-1 rounded-full border border-dashed border-gray-400 px-4 py-2.5 text-gray-700">
            <Icon name="plus" className="h-3.5 w-3.5" />
            新しく作る
          </button>
        )}
      </div>
      {adding && (
        <div className="mt-3 flex gap-2">
          <input
            autoFocus
            value={name}
            maxLength={12}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void add();
              }
            }}
            aria-label="新しいカテゴリーの名前"
            placeholder="例：子育て"
            className="input min-w-0 flex-1"
          />
          <button type="button" className="btn-primary" onClick={add}>
            作る
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
    </section>
  );
}
