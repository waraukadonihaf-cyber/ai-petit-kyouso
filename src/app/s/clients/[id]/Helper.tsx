"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { DraftChange } from "@/lib/ai/types";
import type { BeliefChoice, HelperDraft } from "@/lib/helperDraft";
import { levelLabel } from "@/lib/labels";
import { Icon } from "@/components/Icons";
import { SidePanel } from "@/components/SidePanel";
import { askDraft } from "../reply";

const CHANGES: { key: DraftChange; label: string }[] = [
  { key: "short", label: "短く" },
  { key: "soft", label: "やわらかく" },
  { key: "other", label: "別の案" },
];

/** 返事を手伝う画面。下書きは話の流れと先生の口調で作り、考え方は先生が足したいときだけ入れる。ここからは送らない */
export function Helper({
  clientId,
  ready,
  drafting,
  beliefs,
  onReflect,
  onInvite,
  onVoice,
  onClose,
}: {
  clientId: string;
  ready: HelperDraft | null;
  drafting: boolean;
  /** 足せる考え方 */
  beliefs: BeliefChoice[];
  onReflect: (text: string, draft: HelperDraft) => void;
  onInvite: () => void;
  onVoice: (draft: string) => void;
  onClose: () => void;
}) {
  // 開いている間に新しい相談が届いても、見ている下書きは入れかえない
  const [held, setHeld] = useState(ready);
  if (!held && ready) setHeld(ready);
  const [made, setMade] = useState<HelperDraft | null>(null);
  const [text, setText] = useState<string | null>(null); // 先生が直した文。null なら、まだ直していない
  const [picking, setPicking] = useState(false); // 考え方の一覧を出している
  const [error, setError] = useState("");
  const [asking, startAsking] = useTransition();
  const draft = made ?? held;
  const shown = text ?? draft?.text ?? "";
  const added = draft?.added ?? [];
  const names = beliefs.map((b) => b.title);
  const chips = [...added, ...(draft?.fit ?? []).filter((t) => !added.includes(t) && names.includes(t))];

  function ask({ change, add = added[0] ?? "" }: { change?: DraftChange; add?: string } = {}) {
    setError("");
    startAsking(async () => {
      const r = await askDraft({ clientId, add, change, current: shown }).catch(() => ({ draft: undefined, error: "通信できませんでした。もう一度お試しください。" }));
      if (r.draft) {
        setMade(r.draft);
        setText(null);
      } else setError(r.error ?? "下書きを作れませんでした。");
    });
  }

  // 作っておいた下書きが無ければ、開いたときに頼む
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current || ready || drafting) return;
    asked.current = true;
    ask();
  });

  /** 押すと入れて書き直す。入れてあるものを押すと外す */
  function toggle(title: string) {
    setPicking(false);
    ask({ add: added.includes(title) ? "" : title });
  }

  if (picking)
    return (
      <SidePanel label="ほかの考え方" onClose={onClose}>
        <button type="button" className="-ml-2 flex min-h-11 items-center gap-1 pr-10 text-xl font-bold" onClick={() => setPicking(false)}>
          <Icon name="back" />
          ほかの考え方
        </button>
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
          {beliefs.map((b) => (
            <li key={b.title}>
              <button type="button" aria-pressed={added.includes(b.title)} className={`flex w-full items-center gap-3 px-4 py-3.5 text-left ${added.includes(b.title) ? "bg-brand-50" : "hover:bg-gray-50"}`} onClick={() => toggle(b.title)}>
                <span className="min-w-0 flex-1 break-words">
                  <span className="block text-[15px] font-bold">{b.title}</span>
                  {b.summary && <span className="mt-0.5 block text-xs leading-relaxed text-gray-600">{b.summary}</span>}
                </span>
                {added.includes(b.title) && <span className="shrink-0 text-xs font-bold text-brand-700">足しています</span>}
              </button>
            </li>
          ))}
        </ul>
      </SidePanel>
    );

  return (
    <SidePanel label="返事を手伝う" onClose={onClose}>
      <h2 className="pr-10 text-xl font-bold">返事を手伝う</h2>
      {asking && (
        <p className="text-sm text-gray-600" role="status">
          分身が書いています…
        </p>
      )}
      {!draft && !asking && drafting && <p className="text-sm text-gray-600">届いた相談への下書きを、分身が書いています。できると、ここに出ます。</p>}
      {error && <p className="text-sm text-red-700">{error}</p>}
      {!draft && !asking && !drafting && (
        <button type="button" className="btn-primary h-11 w-full" onClick={() => ask()}>
          下書きを作る
        </button>
      )}

      {draft && (
        <>
          <div className={`rounded-2xl border-2 p-4 focus-within:border-solid focus-within:border-fill focus-within:bg-white ${text === null ? "border-dashed border-brand-400 bg-brand-50" : "border-fill"}`}>
            <label className="mb-1.5 flex items-center justify-between gap-2 text-xs font-bold text-brand-700" htmlFor="helper-draft">
              <span>
                {text === null ? "分身の下書き・まだ送っていません" : "直した下書き・まだ送っていません"}
                {draft.mode !== "claude" && <span className="mt-0.5 block font-normal text-amber-700">仮のAI（話の流れは、まだ読めません）</span>}
              </span>
              <span className="cursor-pointer text-sm underline">直す</span>
            </label>
            <textarea
              id="helper-draft"
              value={shown}
              onChange={(e) => setText(e.target.value)}
              disabled={asking}
              className="field-sizing-content block min-h-20 w-full resize-none bg-transparent text-base leading-loose focus:outline-none disabled:opacity-50"
            />
          </div>
          {draft.heavy && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">重い話題です。送る前に、とくによく確かめてください。</p>}
          {draft.mode === "error" && <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">{draft.rationale}</p>}

          {beliefs.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-bold">考え方を足す</p>
              <div className="flex flex-wrap gap-2">
                {chips.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={added.includes(t)}
                    className={`min-h-11 max-w-full break-words px-4 py-2 text-left ${added.includes(t) ? "btn-primary" : "btn-secondary"}`}
                    disabled={asking}
                    onClick={() => toggle(t)}
                  >
                    {added.includes(t) ? `${t}　×` : `＋ ${t}`}
                  </button>
                ))}
                {names.some((t) => !chips.includes(t)) && (
                  <button type="button" className="btn-secondary h-11 px-4" disabled={asking} onClick={() => setPicking(true)}>
                    {chips.length ? "ほかの考え方" : "一覧から選ぶ"}
                    <Icon name="next" className="h-3.5 w-3.5 text-gray-500" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div>
            <p className="mb-2 text-sm font-bold">分身に直してもらう</p>
            <div className="flex flex-wrap gap-2">
              {CHANGES.map((c) => (
                <button key={c.key} type="button" className="btn-secondary h-11 px-4" disabled={asking || !shown.trim()} onClick={() => ask({ change: c.key })}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <details className="text-xs text-gray-600">
            <summary className="min-h-8 cursor-pointer py-1.5">分身がこう書いた理由</summary>
            <div className="space-y-1 rounded-lg bg-gray-50 p-3">
              <p>{draft.rationale}</p>
              <p>行動の重さ：{levelLabel[draft.level]}</p>
            </div>
          </details>
        </>
      )}

      <button type="button" className="min-h-11 text-sm font-bold text-brand-700 underline" onClick={onInvite}>
        個別セッションに誘う文を使う
      </button>

      {draft && (
        <div className="sticky bottom-0 -mx-5 -mb-[calc(2rem+env(safe-area-inset-bottom))] space-y-2.5 border-t border-gray-200 bg-white px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 md:-mx-7 md:px-7">
          <button type="button" className="btn-primary h-13 w-full text-base" disabled={asking || !shown.trim()} onClick={() => onReflect(shown, draft)}>
            メッセージに反映
          </button>
          <button type="button" className="btn-soft h-11 w-full" disabled={asking || !shown.trim()} onClick={() => onVoice(shown)}>
            <Icon name="mic" />
            下書きを見ながら声で話す
          </button>
        </div>
      )}
    </SidePanel>
  );
}
