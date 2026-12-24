import { Icon } from "@/components/Icons";

const CHOICES = [
  { v: 2, label: "先生が確認してから送る" },
  { v: 1, label: "下書きだけ作る" },
  { v: 3, label: "分身が自動で送る" },
];

/** 分身への任せ方。全件確認の期間中は「自動で送る」を選べない */
export function Autonomy({ phase1, value = 2 }: { phase1: boolean; value?: number }) {
  const now = phase1 && value === 3 ? 2 : value;
  return (
    <fieldset>
      <legend className="label">この考え方を使った返事は</legend>
      <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
        {CHOICES.map((c) => {
          const off = phase1 && c.v === 3;
          return (
            <label key={c.v} className={`flex min-h-12 items-center gap-3 px-3.5 py-2 text-[15px] ${off ? "text-gray-500" : ""}`}>
              <input type="radio" name="autonomy" value={c.v} defaultChecked={c.v === now} disabled={off} className="h-4.5 w-4.5 shrink-0 accent-brand-600" />
              <span>
                {c.label}
                {off && <span className="block text-xs">いまは全件を確認する期間なので、選べません</span>}
              </span>
            </label>
          );
        })}
      </div>
      {phase1 && (
        <p className="mt-2 flex items-center gap-2 text-xs leading-relaxed text-gray-600">
          <Icon name="shield" className="h-4 w-4 text-brand-700" />
          どれを選んでも、返事は先生が確認してから届きます。
        </p>
      )}
    </fieldset>
  );
}
