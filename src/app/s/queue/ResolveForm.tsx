"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { Icon } from "@/components/Icons";
import { hintLines } from "@/lib/platform";
import { resolveAction } from "./actions";

type Mode = "EDIT_SEND" | "OWN" | "INVITE_SESSION" | null;

export function ResolveForm({
  holdItemId,
  draft,
  inviteText,
  noDraft,
  clientId,
  serverTranscription,
}: {
  holdItemId: string;
  draft: string;
  inviteText: string;
  noDraft: boolean;
  clientId: string;
  serverTranscription: boolean;
}) {
  const [state, action, pending] = useActionState(resolveAction, {});
  const [mode, setMode] = useState<Mode>(noDraft ? "OWN" : null);
  const [text, setText] = useState("");
  const [voice, setVoice] = useState(false);
  const [shownAt] = useState(() => Date.now());
  const openedAt = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (openedAt.current) openedAt.current.value = String(Date.now());
  }, []);

  function pick(m: Mode) {
    setMode(m);
    setText(m === "EDIT_SEND" ? draft : m === "INVITE_SESSION" ? inviteText : "");
  }

  if (voice) {
    return (
      <div className="space-y-2">
        <VoiceRecorder clientId={clientId} holdItemId={holdItemId} openedAt={shownAt} hints={hintLines(draft)} serverTranscription={serverTranscription} />
        <button type="button" className="text-sm text-gray-600 underline" onClick={() => setVoice(false)}>
          声で返すのをやめる
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="holdItemId" value={holdItemId} />
      <input type="hidden" name="openedAt" ref={openedAt} defaultValue="0" />
      <input type="hidden" name="choice" value={mode ?? "SEND_AS_IS"} />

      {mode && (
        <div>
          <label className="label">
            {mode === "EDIT_SEND" ? "直した文（次から分身のお手本になります）" : mode === "OWN" ? "あなたが書く返信" : "セッションへのお誘い"}
          </label>
          <textarea
            name="text"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input"
            placeholder={mode === "OWN" ? "スマホの音声入力も使えます" : undefined}
            required
          />
        </div>
      )}

      <div>
        <label className="label">理由をひとこと（任意・相談者には見えません）</label>
        <input name="note" className="input" placeholder="例：言い回しが少しかたかった" />
      </div>

      {state.error && <p className="text-sm text-red-700">{state.error}</p>}

      {mode === null ? (
        <div className="space-y-2.5">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button className="btn-primary h-14 text-base" disabled={pending}>
              {pending ? "送信中…" : "このまま送る"}
            </button>
            <button type="button" className="btn-soft h-14 text-base" onClick={() => setVoice(true)}>
              <Icon name="mic" />
              自分の声で返す
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" className="btn-secondary" onClick={() => pick("EDIT_SEND")}>
              直して送る
            </button>
            <button type="button" className="btn-secondary" onClick={() => pick("OWN")}>
              自分で書く
            </button>
          </div>
          <button type="button" className="mx-auto block pt-1 text-sm font-bold underline" onClick={() => pick("INVITE_SESSION")}>
            個別セッションに誘う
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={pending}>
            {pending ? "送信中…" : "この内容で送る"}
          </button>
          {mode === "OWN" && (
            <button type="button" className="btn-secondary" onClick={() => setVoice(true)}>
              自分の声で返す
            </button>
          )}
          {!noDraft && (
            <button type="button" className="btn-secondary" onClick={() => setMode(null)}>
              もどる
            </button>
          )}
        </div>
      )}
    </form>
  );
}
