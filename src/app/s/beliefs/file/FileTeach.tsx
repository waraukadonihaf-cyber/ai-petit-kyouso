"use client";

import { useState, useTransition } from "react";
import type { BeliefText } from "@/lib/beliefText";
import { uploadForm } from "@/lib/browserFile";
import { BottomBar } from "@/components/BottomBar";
import { Icon } from "@/components/Icons";
import { Row, RowList, RowMark } from "@/components/RowList";
import { addBeliefs } from "../actions";

type Found = BeliefText & { page: number; on: boolean };

/** 資料を渡す → 見つけた考え方から選ぶ → 選んだものだけ教える */
export function FileTeach({ enabled }: { enabled: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [found, setFound] = useState<Found[] | null>(null);
  const [pending, start] = useTransition();
  const picked = found?.filter((f) => f.on && f.title.trim()) ?? [];

  async function read(file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const made = await uploadForm(file);
      if ("error" in made) setError(made.error);
      else {
        const res = await fetch("/api/belief-file", { method: "POST", body: made.fd });
        const json = (await res.json()) as { found?: (BeliefText & { page: number })[]; error?: string };
        if (!json.found) setError(json.error ?? "資料を読めませんでした。");
        else if (json.found.length === 0) setError("この資料からは、考え方を見つけられませんでした。別の資料でお試しください。");
        else {
          setName(file.name);
          setFound(json.found.map((f) => ({ ...f, on: true })));
          window.scrollTo(0, 0);
        }
      }
    } catch {
      setError("資料を送れませんでした。通信を確かめて、もう一度お試しください。");
    }
    setBusy(false);
  }

  if (found) {
    const edit = (i: number, p: Partial<Found>) => setFound(found.map((f, n) => (n === i ? { ...f, ...p } : f)));
    return (
      <div className="space-y-4">
        <p className="break-all text-sm">
          <b>{name}</b>から、{found.length}つ見つけました。
        </p>
        <p className="phrase text-sm leading-relaxed text-gray-700">教えたいものだけ選んでください。「言葉を直す」で、先生の言い方に直せます。</p>
        <ul className="space-y-3">
          {found.map((f, i) => (
            <li key={i} className={`rounded-xl p-4 ${f.on ? "border-2 border-fill bg-brand-50" : "border-2 border-gray-200"}`}>
              <label className="flex cursor-pointer gap-3">
                <input type="checkbox" checked={f.on} onChange={(e) => edit(i, { on: e.target.checked })} className="mt-1 h-5 w-5 shrink-0 accent-brand-600" />
                <span className="min-w-0 flex-1">
                  <span className="phrase block break-words font-bold">{f.title}</span>
                  <span className="phrase mt-1 block break-words text-sm leading-relaxed text-gray-700">
                    {f.summary}
                    {f.page > 0 && `（${f.page}ページ）`}
                  </span>
                </span>
              </label>
              <details className="mt-1 pl-8">
                <summary className="flex min-h-10 cursor-pointer items-center text-sm font-bold text-brand-700">言葉を直す</summary>
                <div className="space-y-2">
                  <input aria-label="考え方の名前" maxLength={100} value={f.title} onChange={(e) => edit(i, { title: e.target.value })} className="input font-bold" />
                  <textarea aria-label="一言で" rows={2} maxLength={300} value={f.summary} onChange={(e) => edit(i, { summary: e.target.value })} className="input" />
                  <textarea aria-label="よく話す例" rows={5} maxLength={2000} value={f.body} onChange={(e) => edit(i, { body: e.target.value })} className="input leading-relaxed" />
                </div>
              </details>
            </li>
          ))}
        </ul>
        <BottomBar tall>
          <button type="button" className="btn-primary h-13 w-full text-base" disabled={picked.length === 0 || pending} onClick={() => start(() => addBeliefs(picked.map(({ title, summary, body }) => ({ title, summary, body }))))}>
            {pending ? "教えています…" : `えらんだ${picked.length}つを教える`}
          </button>
          <button type="button" className="min-h-10 w-full text-sm font-bold text-brand-700" onClick={() => setFound(null)}>
            別の資料をえらぶ
          </button>
        </BottomBar>
      </div>
    );
  }

  return (
    <>
      <p className="phrase text-2xl font-bold leading-snug">先生の資料を渡すと、分身が考え方を見つけます。</p>
      {enabled ? (
        <label className={`flex h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-brand-400 bg-brand-50 font-bold text-brand-700 focus-within:border-brand-600 ${busy ? "pointer-events-none opacity-60" : ""}`}>
          <Icon name="up" className="h-9 w-9" />
          <span aria-live="polite">{busy ? "資料を読んでいます。1分ほどかかります…" : "PDFや写真をえらぶ"}</span>
          <input
            type="file"
            accept="application/pdf,image/*"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              void read(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      ) : (
        <p className="phrase rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
          資料を読むには、本物のAIをつなぐ必要があります。つなぐと、ここからPDFや写真を渡せるようになります。
        </p>
      )}
      {error && (
        <p role="alert" className="phrase text-sm leading-relaxed text-red-700">
          {error}
        </p>
      )}
      <section>
        <h2 className="mb-2 font-bold">たとえば、こんな資料</h2>
        <RowList>
          <Row mark={<RowMark icon="book" />} title="講座やセミナーの資料" />
          <Row mark={<RowMark icon="file" />} title="これまでに書いたブログや本の原稿" />
          <Row mark={<RowMark icon="chat" />} title="手書きのノートの写真" />
        </RowList>
      </section>
      <div className="flex items-center gap-3 rounded-xl bg-gray-100 p-4">
        <Icon name="shield" className="h-6 w-6" />
        <p className="phrase flex-1 text-sm leading-relaxed">資料が相談者に見えることはありません。先生が作ったものだけを入れてください。相談者の名前や相談の記録は、入れないでください。</p>
      </div>
    </>
  );
}
