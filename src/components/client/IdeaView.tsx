import Link from "next/link";
import { CLIENT_BASE } from "@/lib/clientBase";
import type { PublishedIdea } from "@/lib/ideaData";
import { PDF, fileSrc, kindNote, youtubeEmbed, type ShownFile, type ShownIdea } from "@/lib/ideas";
import { Icon } from "@/components/Icons";
import { IdeaNo } from "@/components/IdeaThumb";
import { IdeaRow } from "./IdeaRow";

/** 相談者が、教材を1つ開いたところ。base がなければ、載せる前の確認用（ほかのページへは行けない）。「先生に話す」は、相談者の画面でだけ押せる */
export function IdeaView({
  idea,
  by,
  base,
  no,
  next,
}: {
  idea: ShownIdea;
  by: string;
  base?: string;
  no?: number;
  /** 順番で、この次のもの */
  next?: PublishedIdea | null;
}) {
  const video = idea.kind === "VIDEO";
  const text = idea.kind === "TEXT";
  // 題名と同じ文なら、くり返さない
  const body = idea.body.trim() === idea.title.trim() ? "" : idea.body;
  // 写真は、写真そのものを押すと大きくなる
  const docs = idea.files.filter((f) => f.mimeType === PDF);
  const talkHref = base === CLIENT_BASE ? `${base}/chat?about=${idea.id}` : undefined;
  return (
    <article>
      {!video && (
        <div aria-hidden className={`bg-mesh-cool absolute inset-x-0 top-0 -z-10 [mask-image:linear-gradient(#000_50%,transparent)] ${text ? "h-72" : "h-96"}`} />
      )}
      {base && (
        <Link href={`${base}/ideas`} className="inline-flex items-center gap-2 pb-4 text-sm font-medium">
          <Icon name="back" />
          教材の一覧
        </Link>
      )}
      {video && (
        <iframe
          src={youtubeEmbed(idea.videoId)}
          title={idea.title}
          className="-mx-5 aspect-video w-[calc(100%+2.5rem)] bg-gray-900"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      )}
      {idea.kind === "FILE" && (
        <div className="space-y-6 pt-6">
          {idea.files.map((f) => (
            <FileCover key={f.id} file={f} />
          ))}
        </div>
      )}
      <p className="flex items-baseline gap-2 pt-6 text-xs text-gray-700">
        {no && <IdeaNo no={no} className="text-xl text-gray-900" />}
        {by}の{kindNote(idea)}
      </p>
      <h1 className={`phrase headline mt-2 break-words ${text ? "text-[2.1rem] leading-[1.32]" : "text-[1.75rem] leading-snug"}`}>{idea.title}</h1>
      {body && (
        <p className={`whitespace-pre-wrap break-words text-gray-800 ${text ? "mt-8 text-base leading-[2.05]" : "mt-3 text-[15px] leading-loose"}`}>{body}</p>
      )}
      {video && idea.point && (
        <div className="bg-mesh-cool mt-5 rounded-card p-6">
          <p className="text-[13px] font-medium">この動画でいちばん伝えたいこと</p>
          <p className="phrase headline mt-2 whitespace-pre-wrap text-xl leading-relaxed">{idea.point}</p>
        </div>
      )}
      {docs.length > 0 && (
        <div className="mt-6 space-y-3">
          {docs.map((f) => (
            <a key={f.id} href={fileSrc(f.id)} target="_blank" rel="noopener" className="btn-primary h-13 w-full min-w-0 text-base">
              <span className="truncate">{idea.files.length > 1 ? `「${f.name}」を開く` : "資料を開く"}</span>
            </a>
          ))}
        </div>
      )}
      <p className="mt-6 text-sm font-medium text-brand-700">
        {talkHref ? (
          <Link href={talkHref} className="inline-flex min-h-11 items-center underline">
            思ったことを先生に話す
          </Link>
        ) : (
          <span className="inline-flex min-h-11 items-center underline">思ったことを先生に話す</span>
        )}
      </p>
      {base && next && (
        <section className="mt-10">
          <h2 className="headline mb-3 text-lg">つぎは、これ</h2>
          <Link href={`${base}/ideas/${next.id}`} className="block">
            <IdeaRow idea={next} no={next.no} />
          </Link>
        </section>
      )}
    </article>
  );
}

function FileCover({ file: f }: { file: ShownFile }) {
  if (!f.hasCover) {
    return (
      <div className="mx-auto flex h-56 w-44 flex-col items-center justify-center gap-3 rounded-md bg-white p-4 text-center shadow-lg">
        <Icon name="file" className="h-9 w-9" />
        <span className="line-clamp-3 break-all text-xs">{f.name}</span>
      </div>
    );
  }
  // ファイルはDBから出しているので、next/image の最適化は使わない（登録時に小さくしてある）
  // eslint-disable-next-line @next/next/no-img-element
  const image = <img src={`${fileSrc(f.id)}?cover=1`} alt={f.name} className="mx-auto max-h-96 max-w-full rounded-md bg-white shadow-lg" />;
  if (f.mimeType === PDF) return image;
  return (
    <a href={fileSrc(f.id)} target="_blank" rel="noopener" aria-label={`${f.name}を大きく見る`} className="mx-auto block w-fit cursor-zoom-in">
      {image}
    </a>
  );
}
