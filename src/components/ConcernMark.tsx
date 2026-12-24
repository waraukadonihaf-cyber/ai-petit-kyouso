import { concernText, type SalonStatus } from "@/lib/salonStatus";

/** サロンを気にかけたい理由。なければ何も出さない */
export function ConcernMark({ salon }: { salon: SalonStatus }) {
  if (!salon.concern) return null;
  const urgent = salon.concern === "urgent";
  return (
    <span className={`flex items-center gap-1.5 text-xs font-bold ${urgent ? "text-red-700" : "text-amber-800"}`}>
      <span className={`h-2 w-2 shrink-0 rounded-full ${urgent ? "bg-red-600" : "bg-amber-500"}`} />
      {concernText(salon)}
    </span>
  );
}
