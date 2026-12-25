"use client";

import { useState } from "react";
import { THUMB_LABEL, THUMB_STYLES, THUMB_WORDS_MAX, needsPicture, thumbLines, thumbLook, type ThumbSource } from "@/lib/thumb";
import type { ThumbChoice } from "@/lib/ideas";
import { Icon } from "@/components/Icons";
import { IdeaThumb } from "@/components/IdeaThumb";
import { SidePanel } from "@/components/SidePanel";

/** 一覧に出すサムネイル。文字とデザインをえらぶか、先生の画像を使う */
export function ThumbPicker({
  idea,
  onChange,
  onUpload,
}: {
  idea: ThumbSource;
  onChange: (v: Partial<ThumbChoice>) => void;
  /** 画像を送って、ファイルのIDを返す。うまくいかなければ、先生への案内 */
  onUpload: (file: File) => Promise<{ id: string } | { error: string }>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const look = thumbLook(idea);
  const auto = thumbLines("", idea.title).join("\n");

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    const r = await onUpload(file);
    if ("error" in r) setError(r.error);
    else onChange({ thumbFileId: r.id, thumbStyle: needsPicture(idea.thumbStyle) ? idea.thumbStyle : "image" });
    setBusy(false);
  }

  return (
    <div>
      <p className="label">一覧に出るサムネイル</p>
      <div className="flex items-center gap-4">
        <IdeaThumb idea={idea} className="w-32" />
        <button type="button" className="btn-soft h-11" onClick={() => setOpen(true)}>
          サムネイルを変える
        </button>
      </div>
      {open && (
        <SidePanel label="サムネイル" onClose={() => setOpen(false)}>
          <h2 className="pr-10 text-xl font-bold">サムネイル</h2>
          <div className="flex justify-center rounded-2xl bg-gray-100 py-5">
            <IdeaThumb idea={idea} className="w-56" />
          </div>
          <div>
            <p className="label">デザイン</p>
            <div className="grid grid-cols-3 gap-x-2.5 gap-y-3">
              {["" as const, ...THUMB_STYLES]
                .filter((s) => !needsPicture(s) || idea.thumbFileId)
                .map((s) => (
                  <button key={s} type="button" aria-pressed={idea.thumbStyle === s} onClick={() => onChange({ thumbStyle: s })} className="text-center text-xs font-bold">
                    <IdeaThumb idea={{ ...idea, thumbStyle: s }} className={`w-full ${idea.thumbStyle === s ? "ring-3 ring-[#2f7fd0] ring-offset-2" : ""}`} />
                    <span className="mt-1.5 block">{s ? THUMB_LABEL[s] : "おまかせ"}</span>
                  </button>
                ))}
            </div>
          </div>
          {look.type === "words" && (
            <div>
              <label className="label" htmlFor="thumbWords">
                入れる言葉（改行で、行を分けられます）
              </label>
              <textarea id="thumbWords" rows={3} maxLength={THUMB_WORDS_MAX} value={idea.thumbWords} onChange={(e) => onChange({ thumbWords: e.target.value })} placeholder={auto || "例：許せなくて、いい。"} className="input leading-relaxed" />
              <p className="mt-1.5 text-xs text-gray-600">空のままなら、タイトルから自動で入ります。短いほど大きく出ます。</p>
            </div>
          )}
          <div>
            <p className="label">先生の画像を使う</p>
            <label className={`flex h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-400 text-sm font-bold text-brand-700 focus-within:border-brand-600 ${busy ? "pointer-events-none opacity-60" : ""}`}>
              <Icon name="up" className="h-5 w-5" />
              {busy ? "読みこんでいます…" : idea.thumbFileId ? "ほかの画像にする" : "画像をアップロードする"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  void upload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-600">横5：たて4で、まん中が出ます。入れたあとに「写真に文字」をえらぶと、文字ものせられます。</p>
            {error && (
              <p role="alert" className="mt-1.5 text-sm text-red-700">
                {error}
              </p>
            )}
          </div>
          <button type="button" className="btn-primary h-13 w-full text-base" onClick={() => setOpen(false)} disabled={busy}>
            これにする
          </button>
        </SidePanel>
      )}
    </div>
  );
}
