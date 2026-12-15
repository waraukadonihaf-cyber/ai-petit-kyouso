"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { resolveAction } from "./actions";

type Mode = "EDIT_SEND" | "OWN" | "INVITE_SESSION" | null;

export function ResolveForm({
  holdItemId,
  draft,
  inviteText,
  noDraft,
}: {
  holdItemId: string;
  draft: string;
  inviteText: string;
  noDraft: boolean;
}) {
  const [state, action, pending] = useActionState(resolveAction, {});
  const [mode, setMode] = useState<Mode>(noDraft ? "OWN" : null);
  const [text, setText] = useState("");
  const openedAt = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (openedAt.current) openedAt.current.value = String(Date.now());
  }, []);

  function pick(m: Mode) {
    setMode(m);
    setText(m === "EDIT_SEND" ? draft : m === "INVITE_SESSION" ? inviteText : "");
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
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={pending}>
            {pending ? "送信中…" : "このまま送る"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => pick("EDIT_SEND")}>
            直して送る
          </button>
          <button type="button" className="btn-secondary" onClick={() => pick("OWN")}>
            自分で書く
          </button>
          <button type="button" className="btn-secondary" onClick={() => pick("INVITE_SESSION")}>
            個別セッションに誘う
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={pending}>
            {pending ? "送信中…" : "この内容で送る"}
          </button>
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
