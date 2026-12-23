"use client";

import { useActionState, useState } from "react";
import { VideoThumb } from "@/components/VideoThumb";
import { youtubeId, type IdeaKind } from "@/lib/ideas";
import { saveIdea } from "./actions";

type Initial = { id?: string; beliefId?: string; link?: string; title?: string; point?: string; body?: string; published?: boolean };

/** 動画・文章を載せる入力欄。エラーで戻っても、書いたものが消えないように値を持っておく */
export function IdeaForm({ kind, initial = {} }: { kind: IdeaKind; initial?: Initial }) {
  const [state, action, pending] = useActionState(saveIdea, {});
  const [v, setV] = useState({
    link: initial.link ?? "",
    title: initial.title ?? "",
    point: initial.point ?? "",
    body: initial.body ?? "",
    publish: initial.published ?? true,
  });
  const set = (k: "link" | "title" | "point" | "body") => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const video = kind === "VIDEO";
  const videoId = video ? youtubeId(v.link) : null;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={initial.id ?? ""} />
      <input type="hidden" name="beliefId" value={initial.beliefId ?? ""} />
      <input type="hidden" name="publish" value={v.publish ? "1" : "0"} />
      {video && (
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="link">
              YouTubeのリンクを貼る
            </label>
            <input id="link" name="link" inputMode="url" value={v.link} onChange={set("link")} className="input" placeholder="https://youtu.be/..." />
            <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
              「限定公開」の動画も使えます。ただし、リンクを知っている人は誰でも見られます。「非公開」の動画は、相談者には再生できません。
            </p>
            {v.link.trim() && !videoId && <p className="mt-1 text-xs text-red-700">YouTubeの動画のリンクではないようです。</p>}
          </div>
          {videoId && (
            <div className="relative">
              <VideoThumb videoId={videoId} className="aspect-video w-full rounded-xl" />
              <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-700">この動画が出ます</span>
            </div>
          )}
        </div>
      )}
      <div>
        <label className="label" htmlFor="title">
          タイトル
        </label>
        <input id="title" name="title" maxLength={100} value={v.title} onChange={set("title")} className="input" placeholder="例：まず、自分の土台を整える" />
      </div>
      {video && (
        <div>
          <label className="label" htmlFor="point">
            いちばん伝えたいこと（ひとこと・なくてもかまいません）
          </label>
          <textarea id="point" name="point" rows={2} maxLength={300} value={v.point} onChange={set("point")} className="input" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="body">
          {video ? "動画の説明（なくてもかまいません）" : "相談者に見せる文章"}
        </label>
        <textarea id="body" name="body" rows={video ? 3 : 12} maxLength={10000} value={v.body} onChange={set("body")} className="input leading-relaxed" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[
          { on: true, label: "相談者に見せる" },
          { on: false, label: "下書きにする" },
        ].map((o) => (
          <label
            key={o.label}
            className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-bold ${v.publish === o.on ? "border-brand-600 bg-brand-50" : "border-gray-200"}`}
          >
            <input type="radio" checked={v.publish === o.on} onChange={() => setV({ ...v, publish: o.on })} className="h-4 w-4 shrink-0 accent-brand-600" />
            {o.label}
          </label>
        ))}
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button className="btn-primary h-13 w-full text-base" disabled={pending}>
        {pending ? "保存しています" : v.publish ? "載せる" : "下書きに保存"}
      </button>
    </form>
  );
}
