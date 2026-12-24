/** 名前の1文字目を出す丸 */
export function InitialFace({ name, big = false }: { name: string; big?: boolean }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700 ${big ? "h-12 w-12 text-lg" : "h-9 w-9 text-sm"}`}>
      {[...name][0]}
    </span>
  );
}
