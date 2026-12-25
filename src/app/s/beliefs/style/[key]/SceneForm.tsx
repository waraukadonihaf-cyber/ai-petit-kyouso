"use client";

import { useState, useTransition } from "react";
import { NO_CHOICE, sceneOf } from "@/lib/replyStyle";
import { BottomBar } from "@/components/BottomBar";
import { saveScene } from "../../actions";
import { TalkSample } from "../TalkSample";

type Value = { title: string; choice: string; note: string };

/** ひとつの場面の返し方を、えらんで、言葉を足す */
export function SceneForm({ sceneKey, saved, initial, call }: { sceneKey: string; saved: boolean; initial: Value; call: string }) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const scene = sceneOf(sceneKey);
  const picked = scene?.options.find((o) => o.value === v.choice);

  function save(value: Value) {
    if (!scene && value === v && (!v.title.trim() || !v.note.trim())) return setError("どんなときかと、返し方の両方を書いてください。");
    setError("");
    start(async () => {
      const r = await saveScene({ key: sceneKey, ...value });
      if (r?.error) setError(r.error);
    });
  }

  return (
    <div className="space-y-5">
      {scene ? (
        <fieldset className="space-y-2">
          <legend className="sr-only">返し方</legend>
          {[{ value: "", label: NO_CHOICE, note: "相談に合わせて、分身が考えて返す" }, ...scene.options].map((o) => (
            <label key={o.value} className={`flex cursor-pointer gap-3 rounded-xl p-3.5 ${v.choice === o.value ? "bg-brand-50 ring-2 ring-fill" : "ring-1 ring-gray-300"}`}>
              <input type="radio" name="choice" value={o.value} checked={v.choice === o.value} onChange={() => setV({ ...v, choice: o.value })} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" />
              <span>
                <span className="phrase block text-[15px] font-bold">{o.label}</span>
                <span className="phrase mt-0.5 block text-xs leading-relaxed text-gray-600">{o.note}</span>
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <div>
          <label className="label" htmlFor="scene-title">
            どんなとき？
          </label>
          <input id="scene-title" maxLength={60} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="例：ひさしぶりに連絡をくれたとき" className="input font-bold" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="scene-note">
          {scene ? "先生の言葉で足す（なくても大丈夫）" : "どう返す？"}
        </label>
        <textarea
          id="scene-note"
          rows={4}
          maxLength={1000}
          value={v.note}
          onChange={(e) => setV({ ...v, note: e.target.value })}
          placeholder={scene ? "例：「がんばって」とは言わない。" : "例：来てくれたことをよろこぶ。間があいた理由は聞かない。"}
          className="input field-sizing-content min-h-24 leading-relaxed"
        />
      </div>
      {scene && picked && (
        <div aria-live="polite">
          <TalkSample title="たとえば、こう返します" ask={scene.ask} reply={`${call}、${picked.sample}`} />
          <p className="phrase mt-2 text-xs leading-relaxed text-gray-600">見本の文です。先生が足した言葉は、実際の返事に入ります。「分身に、試しに相談してみる」で確かめられます。</p>
        </div>
      )}
      {!scene && saved && (
        <button type="button" className="min-h-11 text-sm font-bold text-red-700" disabled={pending} onClick={() => save({ title: "", choice: "", note: "" })}>
          この場面を消す
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <BottomBar>
        <button type="button" className="btn-primary h-13 w-full text-base" disabled={pending} onClick={() => save(v)}>
          {pending ? "保存しています…" : "保存する"}
        </button>
      </BottomBar>
    </div>
  );
}
