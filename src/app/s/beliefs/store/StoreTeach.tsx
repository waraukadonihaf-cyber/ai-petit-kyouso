"use client";

import { useState, type ReactNode } from "react";
import type { FoundInIdea } from "@/lib/teachIdea";
import { BottomBar } from "@/components/BottomBar";
import { findInIdea } from "../actions";
import { FoundPicker } from "../FoundPicker";

type Item = { id: string; title: string; taught: boolean; draft: boolean; mini: ReactNode };

/** 倉庫の資料を1つえらぶ → 見つけた考え方から選ぶ → 選んだものだけ教える */
export function StoreTeach({ ideas }: { ideas: Item[] }) {
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [made, setMade] = useState<Extract<FoundInIdea, { byAi: boolean }> | null>(null);
  const picked = ideas.find((i) => i.id === id);

  async function find() {
    setError("");
    setBusy(true);
    try {
      const res = await findInIdea(id);
      if (res.error !== undefined) setError(res.error);
      else {
        setMade(res);
        window.scrollTo(0, 0);
      }
    } catch {
      setError("資料を読めませんでした。通信を確かめて、もう一度お試しください。");
    }
    setBusy(false);
  }

  if (made && picked) {
    const note = made.byAi
      ? made.skipped > 0
        ? `ファイルが大きいので、${made.skipped}点は読んでいません。`
        : undefined
      : "いまは仮のAIなので、先生の文章をそのまま入れました。「言葉を直す」で短くすると、使いやすくなります。";
    return <FoundPicker name={picked.title} found={made.found} ideaId={id} note={note} onBack={() => setMade(null)} />;
  }

  return (
    <div className="space-y-4">
      <p className="phrase text-sm leading-relaxed text-gray-700">えらんだ資料から、返事に使える考え方をAIが見つけます。どれを使うかは、先生が決めます。</p>
      <ul className="divide-y divide-gray-200 border-y border-gray-200">
        {ideas.map((i) => (
          <li key={i.id}>
            <label className="flex min-h-22 cursor-pointer items-center gap-3.5 py-3">
              {i.mini}
              <span className="min-w-0 flex-1">
                <span className="phrase line-clamp-2 break-words text-[15px] font-bold leading-snug">{i.title}</span>
                {(i.taught || i.draft) && <span className={`mt-1 block text-xs ${i.taught ? "font-bold text-brand-700" : "text-gray-600"}`}>{i.taught ? "もう教えました" : "下書き"}</span>}
              </span>
              <input type="radio" name="idea" checked={id === i.id} disabled={busy} onChange={() => (setId(i.id), setError(""))} className="h-6 w-6 shrink-0 accent-brand-600" />
            </label>
          </li>
        ))}
      </ul>
      <BottomBar>
        {error && (
          <p role="alert" className="phrase mb-2 text-sm leading-relaxed text-red-700">
            {error}
          </p>
        )}
        <button type="button" className="btn-primary h-13 w-full text-base" disabled={!id || busy} onClick={find}>
          {busy ? "読んでいます。1分ほどかかります…" : "この資料から見つける"}
        </button>
      </BottomBar>
    </div>
  );
}
