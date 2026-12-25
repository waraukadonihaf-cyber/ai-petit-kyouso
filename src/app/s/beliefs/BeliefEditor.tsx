"use client";

import { useState, type FormEvent } from "react";
import { Dictate } from "@/components/Dictate";
import { previewExample, removeBelief, saveBelief, setBeliefActive, type ExampleResult } from "./actions";
import { Autonomy } from "./Autonomy";
import type { BoardBelief } from "./BeliefBoard";
import { CategoryChips, type Category } from "./CategoryChips";
import { ExampleFix, MOCK_NOTE } from "./ExampleFix";

type Shown = Extract<ExampleResult, { byAi: boolean }> & { state: "new" | "ok" | "fixing" | "model" };

/** その場で書く・直す欄 */
export function BeliefEditor({
  belief,
  categoryId: first,
  categories,
  phase1,
  serverTranscription,
  onClose,
}: {
  belief?: BoardBelief;
  categoryId: string | null;
  categories: Category[];
  phase1: boolean;
  serverTranscription: boolean;
  onClose: (message?: string) => void;
}) {
  const [title, setTitle] = useState(belief?.title ?? "");
  const [text, setText] = useState(belief?.text ?? "");
  const [categoryId, setCategoryId] = useState(first);
  const [shown, setShown] = useState<Shown | null>(null);
  const [busy, setBusy] = useState<"" | "save" | "example">("");
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);

  // 書きかえたら、前の中身で作った例は消す（先生が直したお手本は残す）
  const edited = () => setShown((s) => (s?.state === "model" ? s : null));

  async function run(kind: "save" | "example", work: () => Promise<string | undefined>) {
    setError("");
    setBusy(kind);
    try {
      setError((await work()) ?? "");
    } catch {
      setError("うまくいきませんでした。通信を確かめて、もう一度お試しください。");
    }
    setBusy("");
  }

  const example = () =>
    run("example", async () => {
      const made = await previewExample({ id: belief?.id ?? "", title, text, categoryId }, shown?.example.ask ?? "");
      if (!made.example) return made.error;
      setShown({ ...made, state: "new" });
    });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const autonomy = Number(new FormData(e.currentTarget).get("autonomy")) || 2;
    const model = shown?.state === "ok" || shown?.state === "model";
    // 仮のAIの文は残さない
    const keep = shown && (model || shown.byAi) ? { ...shown.example, model } : null;
    void run("save", async () => {
      const r = await saveBelief({ id: belief?.id ?? "", title, text, categoryId, autonomy, example: keep });
      if (r.error) return r.error;
      onClose("保存しました。次の相談から使います。");
    });
  }

  return (
    <form onSubmit={submit} className="-mx-4 space-y-4 bg-brand-50 px-4 py-4 md:mx-0 md:rounded-b-xl">
      <label className="block">
        <span className="label">考え方（短く、ひとことで）</span>
        <input
          autoFocus={!belief}
          required
          maxLength={100}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            edited();
          }}
          placeholder="例：行く前に、帰る時間を決める"
          className="input font-bold"
        />
      </label>
      <label className="block">
        <span className="label">先生の言葉で、くわしく</span>
        <textarea
          rows={5}
          maxLength={2300}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            edited();
          }}
          placeholder="例：義実家は、2時間いたら十分。「次の予定があるので」と、先に伝えておく。"
          className="input field-sizing-content min-h-36 text-base! leading-relaxed"
        />
      </label>
      <CategoryChips
        categories={categories}
        value={categoryId}
        onChange={(id) => {
          setCategoryId(id);
          edited();
        }}
      />

      {shown?.state === "fixing" ? (
        <ExampleFix
          example={shown.example}
          serverTranscription={serverTranscription}
          onCancel={() => setShown({ ...shown, state: "new" })}
          onSave={(ex) => {
            setShown({ ...shown, example: ex, state: "model" });
            return undefined;
          }}
        />
      ) : (
        <>
          {shown && (
            <div className="rounded-xl bg-white p-4 ring-1 ring-brand-400" aria-live="polite">
              <p className="text-xs font-bold text-brand-800">{shown.state === "new" ? "この考え方だと、こう返します" : "分身のお手本にします（保存すると決まります）"}</p>
              <p className="phrase mt-2 break-words text-xs leading-relaxed text-gray-600">相談：{shown.example.ask}</p>
              <p className="phrase mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{shown.example.reply}</p>
              {!shown.byAi && shown.state === "new" && <p className="phrase mt-2 text-xs leading-relaxed text-gray-600">{MOCK_NOTE}</p>}
              {shown.state === "new" && (
                <div className="mt-3 flex gap-2">
                  {shown.byAi && (
                    <button type="button" className="btn-soft h-11 flex-1" onClick={() => setShown({ ...shown, state: "ok" })}>
                      いい感じ
                    </button>
                  )}
                  <button type="button" className="btn-secondary h-11 flex-1" onClick={() => setShown({ ...shown, state: "fixing" })}>
                    {shown.byAi ? "少しちがう" : "先生の言い方に直す"}
                  </button>
                </div>
              )}
            </div>
          )}
          <button type="button" className="btn-secondary h-12 w-full" disabled={busy !== "" || !title.trim()} onClick={example}>
            {busy === "example" ? "例を作っています…" : shown ? "別の例を見る" : "返事の例を見る"}
          </button>
        </>
      )}

      <details className="text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand-700">返事の送り方を決める</summary>
        <div className="rounded-xl bg-white p-3">
          <Autonomy phase1={phase1} value={belief?.autonomy} />
        </div>
      </details>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary h-12 flex-1 text-base" disabled={busy !== "" || shown?.state === "fixing"}>
          {busy === "save" ? "保存しています…" : "保存する"}
        </button>
        <Dictate
          serverTranscription={serverTranscription}
          label="話す"
          className="btn-secondary h-12 px-4"
          onText={(t) => {
            setText((x) => (x.trim() ? `${x.trimEnd()}\n${t}` : t).slice(0, 2300));
            edited();
          }}
        />
        <button type="button" className="min-h-11 px-2 text-sm font-bold text-gray-600" onClick={() => onClose()}>
          やめる
        </button>
      </div>
      {belief && (
        <div className="border-t border-brand-200 pt-2 text-sm font-bold">
          {removing ? (
            <div className="space-y-2 pt-1">
              <p className="phrase">「{belief.title}」を消しますか？ 元にはもどせません。</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn-danger h-11 flex-1"
                  disabled={busy !== ""}
                  onClick={() =>
                    run("save", async () => {
                      await removeBelief(belief.id);
                      onClose("消しました。");
                      return undefined;
                    })
                  }
                >
                  消す
                </button>
                <button type="button" className="btn-secondary h-11 flex-1" onClick={() => setRemoving(false)}>
                  やめる
                </button>
              </div>
            </div>
          ) : (
            <div className="flex justify-between">
              <button
                type="button"
                className="min-h-11 text-brand-700"
                disabled={busy !== ""}
                onClick={() =>
                  run("save", async () => {
                    await setBeliefActive(belief.id, false);
                    onClose("使うのを止めました。いちばん下から、また使えます。");
                    return undefined;
                  })
                }
              >
                使うのを、いったん止める
              </button>
              <button type="button" className="min-h-11 px-2 text-red-700" onClick={() => setRemoving(true)}>
                消す
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
