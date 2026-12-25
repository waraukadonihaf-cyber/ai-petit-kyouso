/** 相談者について、先生が気をつけること */
export function CareNote({ caution, worsenedBefore }: { caution: string; worsenedBefore: boolean }) {
  if (!caution && !worsenedBefore) return null;
  return (
    <p className="whitespace-pre-wrap break-words rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
      <span className="mr-2 font-bold">気をつけること</span>
      {[caution, worsenedBefore && "悪化した過去があります"].filter(Boolean).join("・")}
    </p>
  );
}
