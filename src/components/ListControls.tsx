"use client";

// 運営の一覧で使う、しぼりこみ・並べ替え・ページ送りの部品

export function Chip({ on, urgent = false, onClick, children }: { on: boolean; urgent?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`whitespace-nowrap rounded-full px-3 py-2 text-sm font-bold ${on ? "bg-fill text-on-fill" : urgent ? "bg-red-100 text-red-800" : "bg-gray-100 text-gray-700 hover:bg-brand-50"}`}
    >
      {children}
    </button>
  );
}

export type Choice<T extends string> = { value: T; options: [T, string][]; onChange: (v: T) => void };

export function Pick<T extends string>({ label, value, options, on, onChange }: { label: string; on: boolean } & Choice<T>) {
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

/** 「120人のうち 1〜50人目」と、前へ・次へ。page は0から */
export function Pager({ total, page, perPage, onTurn }: { total: number; page: number; perPage: number; onTurn: (to: number) => void }) {
  if (total === 0) return null;
  const last = Math.ceil(total / perPage) - 1;
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 text-sm text-gray-700">
      <span>
        {total}人のうち {page * perPage + 1}〜{Math.min(total, (page + 1) * perPage)}人目
      </span>
      {last > 0 && (
        <span className="flex gap-2">
          <button type="button" className="btn-secondary px-4" disabled={page === 0} onClick={() => onTurn(page - 1)}>
            前へ
          </button>
          <button type="button" className="btn-secondary px-4" disabled={page === last} onClick={() => onTurn(page + 1)}>
            次へ
          </button>
        </span>
      )}
    </div>
  );
}
