"use client";

import { useRef, useState } from "react";
import type { BeliefText } from "@/lib/beliefText";
import { BottomBar } from "@/components/BottomBar";
import { Dictate } from "@/components/Dictate";
import { addBelief, organizeAnswer } from "./actions";
import { Autonomy } from "./Autonomy";
import { CategoryChips, type Category } from "./CategoryChips";

/** 相談に、話すか書くかで答える → 整理されたものを確かめる → 教える */
export function TeachFlow({ topic = "", phase1, categories, serverTranscription }: { topic?: string; phase1: boolean; categories: Category[]; serverTranscription: boolean }) {
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [writing, setWriting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [made, setMade] = useState<(BeliefText & { byAi: boolean }) | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  async function organize() {
    if (!answer.trim()) return setError("先生の答えを、話すか書くかしてください。");
    setError("");
    setBusy(true);
    try {
      setMade(await organizeAnswer(answer, topic));
      window.scrollTo(0, 0);
    } catch {
      setError("まとめられませんでした。通信を確かめて、もう一度お試しください。");
    }
    setBusy(false);
  }

  function openBox() {
    setWriting(true);
    requestAnimationFrame(() => box.current?.focus());
  }

  if (made) {
    return (
      <form action={addBelief} className="space-y-4">
        <h2 className="text-xl font-bold">こう覚えます</h2>
        <p className="phrase text-sm leading-relaxed text-gray-700">
          {made.byAi ? "先生の話を、分身がまとめました。ちがうところは直せます。" : "先生の言葉を、そのまま入れました。名前と一言は、短く直すと使いやすくなります。"}
        </p>
        <input type="hidden" name="topic" value={topic} />
        <BeliefFields initial={made} />
        <input type="hidden" name="categoryId" value={categoryId ?? ""} />
        <CategoryChips categories={categories} value={categoryId} onChange={setCategoryId} />
        <Autonomy phase1={phase1} />
        <details className="text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand-700">先生の答えをそのまま見る</summary>
          <p className="whitespace-pre-wrap rounded-xl bg-gray-100 p-4 leading-relaxed">{answer}</p>
        </details>
        <BottomBar tall>
          <button className="btn-primary h-13 w-full text-base">この内容で保存する</button>
          <button type="button" className="min-h-10 w-full text-sm font-bold text-brand-700" onClick={() => setMade(null)}>
            答えにもどる
          </button>
        </BottomBar>
      </form>
    );
  }

  const open = writing || answer !== "";
  return (
    <div className="space-y-5">
      <div className="pt-4">
        <Dictate big serverTranscription={serverTranscription} label={answer ? "押して、続きを話す" : "押して、話して答える"} onText={(t) => setAnswer((a) => (a.trim() ? `${a.trimEnd()}\n${t}` : t))} onUnavailable={openBox} />
        <p className="phrase mx-auto mt-2 max-w-xs text-center text-sm leading-relaxed text-gray-600">いつも相談者に話すように、そのまま話してください。3分まで</p>
      </div>
      {open ? (
        <div>
          <label className="label" htmlFor="teach-answer">
            先生の答え
          </label>
          <textarea id="teach-answer" ref={box} rows={6} maxLength={4000} value={answer} onChange={(e) => setAnswer(e.target.value)} className="input field-sizing-content min-h-40 text-base! leading-relaxed" />
        </div>
      ) : (
        <button type="button" className="btn-secondary h-13 w-full text-base" onClick={openBox}>
          文字で書く
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {open && (
        <BottomBar>
          <button type="button" className="btn-primary h-13 w-full text-base" onClick={organize} disabled={busy}>
            {busy ? "まとめています…" : "まとめを見る"}
          </button>
        </BottomBar>
      )}
    </div>
  );
}

function BeliefFields({ initial }: { initial: BeliefText }) {
  return (
    <>
      <div>
        <label className="label" htmlFor="title">
          考え方の名前
        </label>
        <input id="title" name="title" required maxLength={100} defaultValue={initial.title} placeholder="例：まず自分の土台を整える" className="input font-bold" />
      </div>
      <div>
        <label className="label" htmlFor="summary">
          一言で
        </label>
        <textarea id="summary" name="summary" rows={2} maxLength={300} defaultValue={initial.summary} placeholder="例：相手を変える前に、自分の立ち位置を決める。" className="input leading-relaxed" />
      </div>
      <div>
        <label className="label" htmlFor="body">
          よく話す例（多いほど、先生らしく話せます）
        </label>
        <textarea id="body" name="body" rows={5} maxLength={2000} defaultValue={initial.body} className="input field-sizing-content min-h-32 leading-relaxed" />
      </div>
    </>
  );
}
