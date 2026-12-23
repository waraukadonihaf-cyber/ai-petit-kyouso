import { youtubeThumb } from "@/lib/ideas";

/** YouTubeの動画の画像に、再生の印を重ねたもの */
export function VideoThumb({ videoId, className = "", small = false }: { videoId: string; className?: string; small?: boolean }) {
  return (
    <div className={`bg-mesh-cool relative shrink-0 overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={youtubeThumb(videoId)} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className={`glass flex items-center justify-center rounded-full text-gray-900 ${small ? "h-9 w-9" : "h-16 w-16"}`}>
          <svg aria-hidden viewBox="0 0 24 24" className="ml-[6%] h-[42%] w-[42%]" fill="currentColor">
            <path d="M7 4.500v15l12-7.500z" />
          </svg>
        </span>
      </span>
    </div>
  );
}
