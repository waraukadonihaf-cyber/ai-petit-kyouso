"use client";

import { useRef, useState } from "react";
import { BottomBar } from "@/components/BottomBar";
import { Icon } from "@/components/Icons";
import { tryConsult, type TryResult } from "../actions";
import type { Category } from "../CategoryChips";
import { TeachFlow } from "../TeachFlow";

type Turn = { id: number; message: string; result: TryResult | null; error?: boolean; ok?: boolean };

/** 先生が相談者のつもりで書き、分身の返事を確かめる。ちがえば、その場で教える */
export function TryChat({ phase1, categories, serverTranscription }: { phase1: boolean; categories: Category[]; serverTranscription: boolean }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [teaching, setTeaching] = useState<Turn | null>(null);
  const nextId = useRef(1);
  const waiting = turns.some((t) => !t.result && !t.error);

  const patch = (id: number, p: Partial<Turn>) => setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...p } : t)));

  async function send() {
    const message = text.trim();
    if (!message || waiting) return;
    const id = nextId.current++;
    setTurns((all) => [...all, { id, message, result: null }]);
    setText("");
    try {
      patch(id, { result: await tryConsult(message) });
    } catch {
      patch(id, { error: true });
    }
  }

  if (teaching) {
    return (
      <div className="space-y-4">
        <p className="phrase text-2xl font-bold leading-snug">先生なら、何と伝えますか？</p>
        <div className="rounded-xl bg-gray-100 p-4">
          <p className="text-xs font-bold text-gray-600">試しの相談</p>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{teaching.message}</p>
        </div>
        <TeachFlow phase1={phase1} categories={categories} serverTranscription={serverTranscription} />
        <button type="button" className="flex min-h-11 w-full items-center justify-center text-sm font-bold text-gray-600" onClick={() => setTeaching(null)}>
          教えずに、試しの相談にもどる
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {turns.length === 0 && (
        <p className="phrase rounded-xl bg-brand-50 p-4 text-sm leading-relaxed text-brand-900">相談者のつもりで書いてみてください。いまの考え方と話し方で、分身がどう答えるかを見られます。</p>
      )}
      {turns.map((t, i) => (
        <div key={t.id} className="space-y-3">
          <p className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-fill px-4 py-3 text-[15px] leading-relaxed text-on-fill">{t.message}</p>
          <div className="mr-4 rounded-2xl rounded-bl-md border border-gray-200 p-4 shadow-xs" aria-live="polite">
            <p className="text-xs font-bold text-brand-700">分身の返事</p>
            {t.error ? (
              <p className="mt-1.5 text-sm text-red-700">返事を作れませんでした。もう一度お試しください。</p>
            ) : !t.result ? (
              <p className="mt-1.5 text-sm text-gray-600">考えています…</p>
            ) : (
              <>
                {t.result.reply && <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{t.result.reply}</p>}
                {t.result.note && <p className="phrase mt-2 text-xs leading-relaxed text-gray-600">{t.result.note}</p>}
                {t.result.reply && (
                  <div className="mt-3 border-t border-gray-100 pt-3">
                    <p className="text-xs text-gray-600">使った考え方</p>
                    <p className="mt-1 text-sm font-bold">{t.result.used.join("、") || "当てはまる考え方が、まだありません"}</p>
                  </div>
                )}
              </>
            )}
          </div>
          {t.result?.reply &&
            i === turns.length - 1 &&
            (t.ok ? (
              <p className="text-sm font-bold text-brand-700">よかったです。ほかの相談も、試してみてください。</p>
            ) : (
              <div>
                <p className="mb-2 text-sm font-bold">先生なら、こう言いますか？</p>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" className="btn-soft h-12" onClick={() => patch(t.id, { ok: true })}>
                    このとおり
                  </button>
                  <button type="button" className="btn-secondary h-12" onClick={() => setTeaching(t)}>
                    少しちがう
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-gray-600">「少しちがう」を押すと、先生の言い方を教えられます。</p>
              </div>
            ))}
        </div>
      ))}
      <BottomBar>
        <div className="flex items-end gap-2">
          <textarea
            rows={1}
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="試しの相談"
            placeholder="相談のつもりで書いてみる"
            className="field-sizing-content max-h-40 min-h-12 min-w-0 flex-1 resize-none rounded-3xl border border-gray-300 px-4 py-2.5 text-base leading-relaxed focus:border-fill focus:outline-none"
          />
          <button type="button" onClick={send} disabled={!text.trim() || waiting} aria-label="送る" className="btn-primary h-12 w-12 px-0">
            <Icon name="up" />
          </button>
        </div>
      </BottomBar>
    </div>
  );
}
