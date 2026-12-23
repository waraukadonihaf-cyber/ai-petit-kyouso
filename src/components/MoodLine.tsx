/** 気持ちの波（1〜5、古い順）の折れ線 */
export function MoodLine({ moods, className = "h-11 w-28" }: { moods: number[]; className?: string }) {
  if (moods.length < 2) return null;
  const pts = moods.map((v, i) => [6 + (i * 108) / (moods.length - 1), 38 - (v - 1) * 8]);
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox="0 0 120 44" className={`shrink-0 text-brand-600 ${className}`} role="img" aria-label="気持ちの波">
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="5" fill="currentColor" />
    </svg>
  );
}
