"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { AttachIdea } from "@/components/AttachIdea";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { Icon, type IconName } from "@/components/Icons";
import type { IdeaCard } from "@/lib/ideaData";
import { hintLines } from "@/lib/platform";
import { resolveAction } from "./actions";

/** null は下書きを見ているところ。EDIT_SEND：下書きを直す、OWN：はじめから自分で書く、INVITE_SESSION：セッションに誘う */
type Mode = "EDIT_SEND" | "OWN" | "INVITE_SESSION" | null;

const WRITING = {
  EDIT_SEND: { title: "直しています（次から分身のお手本になります）", send: "直した文を送る" },
  OWN: { title: "自分で書いています", send: "この文を送る" },
  INVITE_SESSION: { title: "個別セッションへのお誘い", send: "お誘いを送る" },
};

export function ResolveForm({
  holdItemId,
  draft,
  inviteText,
  clientId,
  ideas,
  mockAi,
  drafting,
  serverTranscription,
  children,
}: {
  holdItemId: string;
  draft: string;
  inviteText: string;
  clientId: string;
  /** 返事に添えられる考え方 */
  ideas: IdeaCard[];
  mockAi: boolean;
  /** 分身がまだ下書きを書いている */
  drafting: boolean;
  serverTranscription: boolean;
  /** 下書きの下に出す、分身の判断 */
  children: ReactNode;
}) {
  const [state, action, pending] = useActionState(resolveAction, {});
  const [mode, setMode] = useState<Mode>(draft ? null : "OWN");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [voice, setVoice] = useState(false);
  const [ideaId, setIdeaId] = useState("");
  const [choosing, setChoosing] = useState(false);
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
        <VoiceRecorder clientId={clientId} holdItemId={holdItemId} openedAt={shownAt} ideas={ideas} ideaId={ideaId} onIdea={setIdeaId} hints={hintLines(draft)} serverTranscription={serverTranscription} />
        <button type="button" className="p-1 text-sm text-gray-600 underline" onClick={() => setVoice(false)}>
          声で返すのをやめる
        </button>
      </div>
    );
  }

  // 何も直さずに送ったら「このまま送る」と同じ
  const choice = mode === null || (mode === "EDIT_SEND" && text.trim() === draft.trim()) ? "SEND_AS_IS" : mode;

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="holdItemId" value={holdItemId} />
      <input type="hidden" name="openedAt" ref={openedAt} defaultValue="0" />
      <input type="hidden" name="choice" value={choice} />

      {mode === null ? (
        <>
          <div className="ml-6 rounded-2xl border-2 border-dashed border-brand-400 bg-brand-50 p-4">
            <p className="mb-1.5 text-xs font-bold text-brand-700">
              分身の下書き・まだ送っていません
              {mockAi && <span className="ml-1 text-amber-700">仮のAI</span>}
            </p>
            <p className="whitespace-pre-wrap break-words text-[15px] leading-loose">{draft}</p>
          </div>
          {children}
        </>
      ) : (
        <div className="ml-6 space-y-3">
          {!draft && drafting && <p className="text-sm text-gray-600">分身が下書きを書いています。少しあとで開き直すと出ます。待たずに、自分で書いて送ることもできます。</p>}
          <div className="rounded-2xl border-2 border-fill p-4">
            <label className="mb-1.5 block text-xs font-bold text-brand-700" htmlFor="reply-text">
              {WRITING[mode].title}
            </label>
            <textarea
              id="reply-text"
              name="text"
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="field-sizing-content block min-h-36 w-full resize-none text-base leading-loose focus:outline-none"
              placeholder={mode === "OWN" ? "先生の言葉で書いてください" : undefined}
              required
            />
          </div>
          {mode === "EDIT_SEND" && (
            <button type="button" className="p-1 text-sm text-gray-600 underline" onClick={() => pick("OWN")}>
              ぜんぶ消して、自分で書く
            </button>
          )}
          {mode === "INVITE_SESSION" && text.trim() && text.trim() !== inviteText.trim() && (
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" name="keepInvite" className="h-5 w-5 accent-brand-600" />
              次からも、この文で誘う
            </label>
          )}
          <input
            name="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-label="理由をひとこと（相談者には見えません）"
            className="input"
            placeholder={mode === "EDIT_SEND" ? "直した理由をひとこと（書かなくてもOK）" : "先生用のメモ（書かなくてもOK）"}
          />
        </div>
      )}

      <AttachIdea ideas={ideas} text={mode === null ? draft : text} value={ideaId} onChange={setIdeaId} open={choosing} onOpen={setChoosing} />

      {/* スマホでは、下のメニューの場所にボタンをいつも出す。その分の余白を先に取る */}
      <div aria-hidden className="h-16 md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-20 space-y-2.5 border-t border-gray-200 bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 md:sticky md:px-0">
        {state.error && <p className="text-sm text-red-700">{state.error}</p>}
        <button className="btn-primary h-13 w-full text-base" disabled={pending}>
          {pending ? "送信中…" : mode ? WRITING[mode].send : "このまま送る"}
        </button>
        {mode === null ? (
          <div className="grid grid-cols-4 gap-2">
            <Tool icon="file" label="文を直す" onClick={() => pick("EDIT_SEND")} />
            <Tool icon="mic" label="声で返す" onClick={() => setVoice(true)} />
            <Tool icon="calendar" label="会う約束" onClick={() => pick("INVITE_SESSION")} />
            <Tool icon="book" label="考え方" onClick={() => setChoosing(true)} />
          </div>
        ) : draft ? (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-secondary h-11 px-2" onClick={() => pick(null)}>
              もとの下書きにもどす
            </button>
            <button type="button" className="btn-soft h-11 px-2" onClick={() => setChoosing(true)}>
              <Icon name="book" />
              考え方を添える
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <Tool icon="mic" label="声で返す" onClick={() => setVoice(true)} />
            {mode === "OWN" ? (
              <Tool icon="calendar" label="会う約束に誘う" onClick={() => pick("INVITE_SESSION")} />
            ) : (
              <Tool icon="file" label="自分で書く" onClick={() => pick("OWN")} />
            )}
            <Tool icon="book" label="考え方" onClick={() => setChoosing(true)} />
          </div>
        )}
      </div>
    </form>
  );
}

function Tool({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-1 rounded-xl bg-brand-50 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100">
      <Icon name={icon} />
      {label}
    </button>
  );
}
