import Link from "next/link";
import type { ReactNode } from "react";
import type { ShownIdea } from "@/lib/ideas";
import { Icon } from "@/components/Icons";
import { IdeaThumb } from "@/components/IdeaThumb";

/** 相談者のホームのカードの1行。href がなければ、先生の確認用（押せない）。arrow を外すと、読むだけの行 */
export function HomeRow({ href, mark, markClass = "bg-canvas", label, title, arrow = true }: { href?: string; mark: ReactNode; markClass?: string; label: string; title: string; arrow?: boolean }) {
  const box = "flex items-center gap-4 py-3.5";
  const inner = (
    <>
      <span className={`flex h-13 w-16 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl ${markClass}`}>{mark}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-gray-600">{label}</span>
        <span className="phrase mt-0.5 line-clamp-2 break-words text-[15px] font-medium leading-snug">{title}</span>
      </span>
      {arrow && <Icon name="next" className="h-4.5 w-4.5 shrink-0 text-gray-500" />}
    </>
  );
  return href ? (
    <Link href={href} className={box}>
      {inner}
    </Link>
  ) : (
    <div className={box}>{inner}</div>
  );
}

/** ホームに出す、先生の考え方1つ */
export function IdeaHomeRow({ idea, by, waiting, base }: { idea: ShownIdea; by: string; waiting: boolean; base?: string }) {
  return (
    <HomeRow
      href={base && `${base}/ideas/${idea.id}`}
      mark={<IdeaThumb idea={idea} className="w-full" />}
      label={waiting ? "返事を待つ間に" : `${by}の考え方`}
      title={idea.title}
    />
  );
}
