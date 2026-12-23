import { photoSrc } from "@/lib/photo";

/** 先生の写真。まだ登録がなければ、名前の1文字目を出す */
export function SalonFace({
  salon,
  className = "",
  textClass = "text-lg",
}: {
  salon: { id: string; supporterName: string; photo: { updatedAt: Date } | null };
  className?: string;
  textClass?: string;
}) {
  if (salon.photo) {
    return (
      // 写真はDBから出しているので、next/image の最適化は使わない（登録時に小さくしてある）
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photoSrc(salon.id, salon.photo.updatedAt)} alt={salon.supporterName} className={`shrink-0 object-cover ${className}`} />
    );
  }
  return (
    <span className={`flex shrink-0 items-center justify-center bg-mesh font-medium text-gray-900 ${textClass} ${className}`}>
      {salon.supporterName.slice(0, 1)}
    </span>
  );
}
