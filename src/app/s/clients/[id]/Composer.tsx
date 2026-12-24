"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Icon } from "@/components/Icons";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { sendDirect } from "../actions";

/** 相談者のページの下に、いつも出しておく入力欄。文字か声で送る */
export function Composer({ clientId, name, startWithVoice, serverTranscription }: { clientId: string; name: string; startWithVoice: boolean; serverTranscription: boolean }) {
  const [voice, setVoice] = useState(startWithVoice);
  const form = useRef<HTMLFormElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (voice) box.current?.scrollIntoView({ block: "center" });
  }, [voice]);

  if (voice) {
    return (
      <div ref={box} className="space-y-2">
        <VoiceRecorder clientId={clientId} serverTranscription={serverTranscription} />
        <button type="button" className="p-1 text-sm text-gray-600 underline" onClick={() => setVoice(false)}>
          文字で送る
        </button>
      </div>
    );
  }

  return (
    <form
      ref={form}
      action={async (fd) => {
        await sendDirect(fd);
        form.current?.reset();
      }}
      className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] -mx-4 flex items-end gap-2 border-t border-gray-200 bg-white px-4 py-2.5 md:bottom-0 md:mx-0 md:px-0"
    >
      <input type="hidden" name="clientId" value={clientId} />
      <textarea
        name="body"
        rows={1}
        required
        aria-label={`${name}さんへのメッセージ`}
        placeholder="メッセージを書く"
        className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none rounded-3xl border border-gray-300 px-4 py-2.5 text-base focus:border-brand-600 focus:outline-none"
      />
      <SendButton />
      <button type="button" className="btn-soft h-11 px-4" onClick={() => setVoice(true)}>
        <Icon name="mic" />声
      </button>
    </form>
  );
}

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn-primary h-11 px-4" disabled={pending}>
      {pending ? "送信中" : "送る"}
    </button>
  );
}
