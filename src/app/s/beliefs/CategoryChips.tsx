"use client";

export type Category = { id: string; name: string };
export const ANY = "どの相談にも";

/** 分類を1つえらぶ。えらばなければ「どの相談にも」使う */
export function CategoryChips({ categories, value, onChange }: { categories: Category[]; value: string | null; onChange: (id: string | null) => void }) {
  return (
    <div role="group" aria-label="分類">
      <p className="label">分類</p>
      <div className="flex flex-wrap gap-2 text-sm font-bold">
        {[{ id: null, name: ANY }, ...categories].map((c) => (
          <button
            key={c.id ?? ""}
            type="button"
            aria-pressed={c.id === value}
            onClick={() => onChange(c.id)}
            className={`min-h-10 rounded-full border px-3.5 ${c.id === value ? "border-fill bg-fill text-on-fill" : "border-gray-300 bg-white"}`}
          >
            {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}
