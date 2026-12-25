import { fileSrc } from "@/lib/ideas";
import { thumbLook, type ThumbLook, type ThumbSource } from "@/lib/thumb";
import { Icon } from "./Icons";
import { VideoThumb } from "./VideoThumb";

const MINCHO = { fontFamily: '"Zen Old Mincho", "Hiragino Mincho ProN", "Yu Mincho", serif', fontWeight: 500 };

/** 考え方1つのサムネイル。幅は className で決める。文字の大きさは、幅に合わせて変わる */
export function IdeaThumb({ idea, className = "w-30" }: { idea: ThumbSource; className?: string }) {
  const look = thumbLook(idea);
  return (
    <span aria-hidden className={`theme-client @container relative block aspect-[5/4] shrink-0 overflow-hidden rounded-[14%/17.5%] text-left text-gray-900 ${className}`}>
      <Inside look={look} />
      {idea.kind === "VIDEO" && look.type !== "video" && <PlayMark />}
      {look.type === "picture" && idea.files.length > 1 && !idea.thumbStyle && (
        <span className="absolute bottom-[6%] right-[5%] rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-medium leading-tight text-white">{idea.files.length}点</span>
      )}
    </span>
  );
}

function Inside({ look }: { look: ThumbLook }) {
  if (look.type === "video") return <VideoThumb videoId={look.videoId} small className="h-full w-full" />;
  if (look.type === "words") return <Words {...look} />;
  if (look.type === "picture" && !look.pdf) return <Picture id={look.fileId} />;
  return (
    <span className="bg-mesh-cool flex h-full w-full justify-center">
      {look.type === "picture" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${fileSrc(look.fileId)}?cover=1`} alt="" className="mt-[10%] w-3/5 self-start rounded-t-[4%] bg-white shadow-md" />
      ) : (
        <Icon name="file" className="h-1/3 w-1/3 self-center" />
      )}
    </span>
  );
}

// ファイルはDBから出しているので、next/image の最適化は使わない（登録時に小さくしてある）
// eslint-disable-next-line @next/next/no-img-element
const Picture = ({ id }: { id: string }) => <img src={`${fileSrc(id)}?cover=1`} alt="" className="absolute inset-0 h-full w-full object-cover" />;

/** いちばん長い行と行の数から、はみ出さない文字の大きさ（幅に対する%）を決める */
function fit(lines: string[], max: number, along: number, across: number): string {
  const longest = Math.max(1, ...lines.map((l) => l.length));
  return `${Math.min(max, along / longest, across / Math.max(1, lines.length))}cqw`;
}

function Words({ style, lines, pictureId }: Extract<ThumbLook, { type: "words" }>) {
  const rows = lines.map((l, i) => (
    <span key={i} className="block whitespace-nowrap">
      {l}
    </span>
  ));
  const low = "headline absolute bottom-[9%] left-[9%] leading-[1.28]";
  switch (style) {
    case "tate":
      return (
        <span className="bg-mesh-cool flex h-full w-full items-center justify-center">
          <span className="[writing-mode:vertical-rl]" style={{ ...MINCHO, fontSize: fit(lines, 13, 60, 46), lineHeight: 1.65 }}>
            {lines.map((l, i) => (
              <span key={i} className="block whitespace-nowrap" style={{ paddingTop: `${i * 0.8}em` }}>
                {l}
              </span>
            ))}
          </span>
        </span>
      );
    case "paper":
      return (
        <span className="flex h-full w-full flex-col items-center justify-center bg-[#efe9df] text-center">
          <span style={{ ...MINCHO, fontSize: fit(lines, 16, 84, 40), lineHeight: 1.5 }}>{rows}</span>
          <span className="mt-[4%] h-[1.5cqw] w-[13%] bg-brand-500" />
        </span>
      );
    case "big":
      return (
        <span className="headline flex h-full w-full flex-col justify-center bg-[#ffe1a8] pl-[8%]">
          <span className="whitespace-nowrap leading-[1.2]" style={{ fontSize: fit(lines.slice(0, 1), 35, 84, 35) }}>
            {lines[0]}
          </span>
          {lines.length > 1 && (
            <span className="mt-[2%] leading-[1.3]" style={{ fontSize: fit(lines.slice(1), 13, 84, 26) }}>
              {rows.slice(1)}
            </span>
          )}
        </span>
      );
    case "maru":
      return (
        <span className="block h-full w-full bg-[#bcd3ff]">
          <span className="bg-orb absolute -right-[17%] -top-[19%] aspect-square w-[62%] shadow-none!" />
          <span className={low} style={{ fontSize: fit(lines, 20, 80, 46) }}>
            {rows}
          </span>
        </span>
      );
    case "photo":
      return (
        <span className="block h-full w-full bg-gray-700">
          <Picture id={pictureId} />
          <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/5" />
          <span className={`${low} text-white`} style={{ fontSize: fit(lines, 16, 82, 48) }}>
            {rows}
          </span>
        </span>
      );
    default:
      return (
        <span className="bg-mesh block h-full w-full">
          <span className={low} style={{ fontSize: fit(lines, 16.5, 82, 48) }}>
            {rows}
          </span>
        </span>
      );
  }
}

const PlayMark = () => (
  <span className="glass absolute right-[6%] top-[7%] flex aspect-square w-[22%] items-center justify-center rounded-full">
    <Icon name="play" className="h-3/5 w-3/5" />
  </span>
);

/** 「No.11」。数字は細い欧文で見せる */
export function IdeaNo({ no, className = "text-[17px]" }: { no: number; className?: string }) {
  return (
    <span className={`font-normal leading-none ${className}`} style={{ fontFamily: '"Instrument Serif", serif' }}>
      No.{no}
    </span>
  );
}
