"use client";

import { useState } from "react";
import { beliefExample, saveModel, type ExampleResult } from "./actions";
import type { BoardBelief } from "./BeliefBoard";
import { ExampleFix, MOCK_NOTE } from "./ExampleFix";

type Shown = Extract<ExampleResult, { byAi: boolean }>;

/** 考え方の下に出す「たとえば、こう返します」 */
export function BeliefExample({ belief, serverTranscription }: { belief: BoardBelief; serverTranscription: boolean }) {
  const [fresh, setFresh] = useState<Shown | null>(null);
  const [fixing, setFixing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const now = fresh ?? (belief.example ? { example: belief.example, byAi: true } : null);
  const model = !fresh && belief.exampleModel;

  async function more() {
    setBusy(true);
    setError("");
    try {
      const r = await beliefExample(belief.id, now?.example.ask ?? "");
      if (r.example) setFresh(r);
      else setError(r.error);
    } catch {
      setError("例を作れませんでした。通信を確かめて、もう一度お試しください。");
    }
    setBusy(false);
  }

  const problem = error && (
    <p role="alert" className="mt-1 text-xs text-red-700">
      {error}
    </p>
  );
  if (!now) {
    return (
      <>
        <button type="button" onClick={more} disabled={busy} className="min-h-11 text-sm font-bold text-brand-700 disabled:opacity-60">
          {busy ? "例を作っています…" : "返事の例を見る"}
        </button>
        {problem}
      </>
    );
  }
  if (fixing) {
    return (
      <div className="mt-3">
        <ExampleFix
          example={now.example}
          serverTranscription={serverTranscription}
          onCancel={() => setFixing(false)}
          onSave={async (ex) => {
            const r = await saveModel(belief.id, ex).catch(() => ({ error: "保存できませんでした。もう一度お試しください。" }));
            if (r.error) return r.error;
            setFresh(null);
            setFixing(false);
          }}
        />
      </div>
    );
  }
  return (
    <div className="mt-3 rounded-xl bg-brand-50 p-3.5" aria-live="polite">
      <p className="text-xs font-bold text-brand-800">{model ? "先生のお手本" : "たとえば、こう返します"}</p>
      {now.example.ask && <p className="phrase mt-1.5 break-words text-xs leading-relaxed text-gray-600">相談：{now.example.ask}</p>}
      <p className="phrase mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed">{now.example.reply}</p>
      {!now.byAi && <p className="phrase mt-1.5 text-xs leading-relaxed text-gray-600">{MOCK_NOTE}</p>}
      <div className="flex gap-5 text-xs font-bold text-brand-700">
        <button type="button" className="min-h-11" onClick={() => setFixing(true)}>
          言い方を直す
        </button>
        <button type="button" className="min-h-11 disabled:opacity-60" disabled={busy} onClick={more}>
          {busy ? "作っています…" : "別の例を見る"}
        </button>
        {fresh && belief.exampleModel && (
          <button type="button" className="min-h-11" onClick={() => setFresh(null)}>
            お手本にもどす
          </button>
        )}
      </div>
      {problem}
    </div>
  );
}
