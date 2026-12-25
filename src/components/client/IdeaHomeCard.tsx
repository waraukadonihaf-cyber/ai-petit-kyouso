import Link from "next/link";
import { fileSrc, kindNote, type ShownIdea } from "@/lib/ideas";
import { IdeaThumb } from "@/components/IdeaThumb";
import { VideoThumb } from "@/components/VideoThumb";

/** 相談者のホームに出す、先生の考え方1つ。base がなければ、先生の確認用（押せない） */
export function IdeaHomeCard({ idea, by, waiting, base }: { idea: ShownIdea; by: string; waiting: boolean; base?: string }) {
  const made = idea.thumbStyle !== ""; // 先生がサムネイルを作ってある
  const video = !made && idea.kind === "VIDEO";
  const cover = !made && idea.kind === "FILE" ? idea.files.find((f) => f.hasCover) : undefined;
  const inner = (
    <>
      {made && <IdeaThumb idea={idea} className="w-full" />}
      {video && <VideoThumb videoId={idea.videoId} className="aspect-video w-full rounded-[1.25rem]" />}
      {cover && (
        <div className="bg-mesh-cool h-44 overflow-hidden rounded-[1.25rem] px-6 pt-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${fileSrc(cover.id)}?cover=1`} alt="" className="mx-auto w-40 rounded-t-md bg-white shadow-md" />
        </div>
      )}
      <div className={made || video || cover ? "px-3 pb-2 pt-3" : "bg-mesh-cool rounded-[1.25rem] p-6"}>
        <p className="text-xs text-gray-600">
          {by}の{kindNote(idea)}
        </p>
        <p className={`phrase headline mt-1 break-words leading-snug ${made || video || cover ? "text-lg" : "text-2xl"}`}>{idea.title}</p>
      </div>
    </>
  );
  return (
    <section className="card p-3">
      <div className="flex items-center justify-between gap-3 px-3 pb-3 pt-2">
        <h2 className="headline text-xl">{waiting ? "返事を待つ間に" : `${by}の考え方`}</h2>
        {base ? (
          <Link href={`${base}/ideas`} className="shrink-0 text-xs text-brand-700 underline">
            すべて見る →
          </Link>
        ) : (
          <span className="shrink-0 text-xs text-brand-700 underline">すべて見る →</span>
        )}
      </div>
      {base ? (
        <Link href={`${base}/ideas/${idea.id}`} className="block">
          {inner}
        </Link>
      ) : (
        inner
      )}
    </section>
  );
}
