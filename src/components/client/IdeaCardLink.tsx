import Link from "next/link";
import type { IdeaCard } from "@/lib/ideaData";
import { Icon } from "@/components/Icons";
import { IdeaNo, IdeaThumb } from "@/components/IdeaThumb";

/** 返事に添えられた考え方。押すとその投稿が開く */
export function IdeaCardLink({ card, base }: { card: IdeaCard; base: string }) {
  return (
    <Link href={`${base}/ideas/${card.id}`} className="block w-64 rounded-card bg-white p-3 shadow-xs">
      <IdeaThumb idea={card} className="w-full" />
      <span className="flex items-center gap-3 px-1.5 pb-1 pt-3">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-xs text-gray-600">
            <IdeaNo no={card.no} className="text-[17px] text-gray-900" />
            {card.category}
          </span>
          <span className="phrase headline mt-1 block break-words text-[17px] leading-snug">{card.title}</span>
        </span>
        <Icon name="next" />
      </span>
    </Link>
  );
}
