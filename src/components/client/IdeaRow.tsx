import type { ReactNode } from "react";
import type { ThumbSource } from "@/lib/thumb";
import { IdeaNo, IdeaThumb } from "@/components/IdeaThumb";

/** 相談者の一覧に出す1行。children は番号のとなりの印 */
export function IdeaRow({ idea, no, children }: { idea: ThumbSource; no: number; children?: ReactNode }) {
  return (
    <span className="flex items-center gap-4 rounded-card bg-white p-3 shadow-xs">
      <IdeaThumb idea={idea} />
      <span className="min-w-0 flex-1 pr-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-600">
          <IdeaNo no={no} className="text-[17px] text-gray-900" />
          {children}
        </span>
        <span className="phrase headline mt-1.5 block break-words text-[17px] leading-snug">{idea.title}</span>
      </span>
    </span>
  );
}
