"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { DraftChange } from "@/lib/ai/types";
import type { HelperDraft } from "@/lib/helperDraft";
import { levelLabel } from "@/lib/labels";
import { Icon } from "@/components/Icons";
import { SidePanel } from "@/components/SidePanel";
import { askDraft } from "../reply";

const CHANGES: { key: DraftChange; label: string }[] = [
  { key: "short", label: "短く" },
  { key: "soft", label: "やわらかく" },
  { key: "other", label: "別の案" },
];

/** 返事を手伝う画面。下書きを作って直すだけで、ここからは送らない */
export function Helper({
  clientId,
  name,
  ready,
  drafting,
  typed,
  onReflect,
  onInvite,
  onVoice,
  onClose,
}: {
  clientId: string;
  name: string;
  ready: HelperDraft | null;
  drafting: boolean;
  /** チャットの入力欄に、先生が書きかけていた文 */
  typed: string;
  onReflect: (text: string, draft: HelperDraft) => void;
  onInvite: () => void;
  onVoice: (draft: string) => void;
  onClose: () => void;
}) {
  const [wish, setWish] = useState(typed);
  // 開いている間に新しい相談が届いても、見ている下書きは入れかえない
  const [held, setHeld] = useState(ready);
  if (!held && ready) setHeld(ready);
  const [made, setMade] = useState<HelperDraft | null>(null);
  const [text, setText] = useState<string | null>(null); // 先生が直した文。null なら、まだ直していない
  const [error, setError] = useState("");
  const [asking, startAsking] = useTransition();
  const draft = made ?? held;
  const shown = text ?? draft?.text ?? "";

  function ask(change?: DraftChange) {
    setError("");
    startAsking(async () => {
      const r = await askDraft({ clientId, wish, change, current: shown }).catch(() => ({ draft: undefined, error: "通信できませんでした。もう一度お試しください。" }));
      if (r.draft) {
        setMade(r.draft);
        setText(null);
      } else setError(r.error ?? "下書きを作れませんでした。");
    });
  }

  return (
    <SidePanel label="返事を手伝う" onClose={onClose}>
      <h2 className="pr-10 text-xl font-bold">返事を手伝う</h2>
      <div>
        <label className="label" htmlFor="helper-wish">
          {name}さんに伝えたいこと（書かなくてもOK）
        </label>
        <textarea id="helper-wish" rows={1} maxLength={500} value={wish} onChange={(e) => setWish(e.target.value)} className="input field-sizing-content resize-none" placeholder="例：昨日はよく眠れたか聞きたい" />
        {(!draft || wish.trim()) && (
          <button type="button" className={`${draft ? "btn-soft" : "btn-primary"} mt-2 h-11 w-full`} disabled={asking} onClick={() => ask()}>
            {draft ? "これを入れて書き直す" : "下書きを作る"}
          </button>
        )}
      </div>

      {asking && (
        <p className="text-sm text-gray-600" role="status">
          分身が書いています…
        </p>
      )}
      {!draft && !asking && drafting && <p className="text-sm text-gray-600">届いた相談への下書きを、分身が書いています。できると、ここに出ます。</p>}
      {error && <p className="text-sm text-red-700">{error}</p>}

      {draft && (
        <>
          <div className={`rounded-2xl border-2 p-4 focus-within:border-solid focus-within:border-fill focus-within:bg-white ${text === null ? "border-dashed border-brand-400 bg-brand-50" : "border-fill"}`}>
            <label className="mb-1.5 flex items-center justify-between gap-2 text-xs font-bold text-brand-700" htmlFor="helper-draft">
              <span>
                {text === null ? "分身の下書き・まだ送っていません" : "直した下書き・まだ送っていません"}
                {draft.mode !== "claude" && <span className="ml-1 text-amber-700">仮のAI</span>}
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

          <div>
            <p className="mb-2 text-sm font-bold">分身に直してもらう</p>
            <div className="flex flex-wrap gap-2">
              {CHANGES.map((c) => (
                <button key={c.key} type="button" className="btn-secondary h-11 px-4" disabled={asking || !shown.trim()} onClick={() => ask(c.key)}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-bold">この下書きに使った考え方</p>
            {draft.beliefs.length === 0 ? (
              <p className="text-sm text-gray-600">当てはまる考え方が、まだありません。</p>
            ) : (
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                {draft.beliefs.map((b) => (
                  <li key={b.id}>
                    {/* 書きかけの文が消えないように、別の画面で開く */}
                    <Link href={`/s/beliefs/${b.id}`} target="_blank" className="flex min-h-12 items-center justify-between gap-3 px-4 py-2.5 text-[15px]">
                      {b.title}
                      <Icon name="next" className="h-4 w-4 text-gray-500" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <details className="mt-2 text-xs text-gray-600">
              <summary className="min-h-8 cursor-pointer py-1.5">分身がこう書いた理由</summary>
              <div className="space-y-1 rounded-lg bg-gray-50 p-3">
                <p>{draft.rationale}</p>
                <p>行動の重さ：{levelLabel[draft.level]}</p>
              </div>
            </details>
          </div>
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
