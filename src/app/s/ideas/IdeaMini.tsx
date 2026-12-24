import { fileSrc, type ShownIdea } from "@/lib/ideas";
import { VideoThumb } from "@/components/VideoThumb";
import { Icon } from "@/components/Icons";

/** 相談者からの見え方を、小さくしたもの（一覧の行に出す） */
export function IdeaMini({ idea }: { idea: Pick<ShownIdea, "kind" | "title" | "videoId" | "files"> }) {
  const box = "h-16 w-[4.75rem] shrink-0 rounded-lg";
  if (idea.kind === "VIDEO" && idea.videoId) return <VideoThumb videoId={idea.videoId} small className={box} />;
  const cover = idea.files.find((f) => f.hasCover);
  return (
    <span aria-hidden className={`theme-client bg-mesh-cool flex flex-col gap-1 overflow-hidden px-2 pt-2 ${box}`}>
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${fileSrc(cover.id)}?cover=1`} alt="" className="mx-auto w-11 rounded-t-xs bg-white shadow-sm" />
      ) : idea.kind === "TEXT" ? (
        <>
          <span className="line-clamp-2 break-all text-[8px] font-medium leading-[1.35] text-gray-900">{idea.title || "……"}</span>
          <span className="h-0.5 w-full rounded bg-white/80" />
          <span className="h-0.5 w-full rounded bg-white/80" />
          <span className="h-0.5 w-1/2 rounded bg-white/80" />
        </>
      ) : (
        <Icon name={idea.kind === "VIDEO" ? "play" : "file"} className="m-auto h-6 w-6 text-gray-900" />
      )}
    </span>
  );
}
