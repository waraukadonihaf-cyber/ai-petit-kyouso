"use client";

import { useState } from "react";
import type { Example } from "@/lib/ai/example";
import { Dictate } from "@/components/Dictate";

/** 返事の例を、先生の言い方に直す。直したものは、分身のお手本になる */
export function ExampleFix({ example, serverTranscription, onSave, onCancel }: { example: Example; serverTranscription: boolean; onSave: (e: Example) => Promise<string | undefined> | string | undefined; onCancel: () => void }) {
  const [reply, setReply] = useState(example.reply);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (!reply.trim()) return setError("先生なら何と返すかを、書いてください。");
    setBusy(true);
    setError((await onSave({ ask: example.ask, reply: reply.trim() })) ?? "");
    setBusy(false);
  }

  return (
    <div className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-brand-400">
      <p className="phrase text-sm leading-relaxed text-gray-700">先生ならどう言うかを書くと、分身がお手本にします。</p>
      <p className="phrase break-words rounded-lg bg-gray-100 p-3 text-sm leading-relaxed">
        <span className="block text-xs font-bold text-gray-600">相談の例</span>
        {example.ask}
      </p>
      <label className="block">
        <span className="label">先生なら、こう返す</span>
        <textarea rows={5} maxLength={2000} value={reply} onChange={(e) => setReply(e.target.value)} className="input field-sizing-content min-h-36 leading-relaxed" />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary h-12 flex-1" disabled={busy} onClick={save}>
          これをお手本にする
        </button>
        <Dictate serverTranscription={serverTranscription} label="話す" className="btn-secondary h-12 px-4" onText={(t) => setReply((r) => (r.trim() ? `${r.trimEnd()}\n${t}` : t))} />
        <button type="button" className="min-h-11 px-2 text-sm font-bold text-gray-600" onClick={onCancel}>
          やめる
        </button>
      </div>
    </div>
  );
}

export const MOCK_NOTE = "いまは仮のAIの文です。本物のAIをつなぐと、先生の考え方と話し方で書きます。";
