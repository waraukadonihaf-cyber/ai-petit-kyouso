"use client";

import { useState } from "react";
import type { FoundBelief } from "@/lib/ai/teach";
import { uploadForm } from "@/lib/browserFile";
import { Icon } from "@/components/Icons";
import { Row, RowList, RowMark } from "@/components/RowList";
import { FoundPicker } from "../FoundPicker";

/** 資料を渡す → 見つけた考え方から選ぶ → 選んだものだけ教える */
export function FileTeach({ enabled }: { enabled: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [found, setFound] = useState<FoundBelief[] | null>(null);

  async function read(file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const made = await uploadForm(file);
      if ("error" in made) setError(made.error);
      else {
        const res = await fetch("/api/belief-file", { method: "POST", body: made.fd });
        const json = (await res.json()) as { found?: FoundBelief[]; error?: string };
        if (!json.found) setError(json.error ?? "資料を読めませんでした。");
        else if (json.found.length === 0) setError("この資料からは、考え方を見つけられませんでした。別の資料でお試しください。");
        else {
          setName(file.name);
          setFound(json.found);
          window.scrollTo(0, 0);
        }
      }
    } catch {
      setError("資料を送れませんでした。通信を確かめて、もう一度お試しください。");
    }
    setBusy(false);
  }

  if (found) return <FoundPicker name={name} found={found} onBack={() => setFound(null)} />;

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
