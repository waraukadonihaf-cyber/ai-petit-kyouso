"use client";

import { useState } from "react";

/** 先生に送る文章をコピーするボタン。押すと、コピーした文章も見せる */
export function CopyMessage({ message }: { message: string }) {
  const [copied, setCopied] = useState<"ok" | "failed" | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <div className="space-y-2" aria-live="polite">
      <button type="button" className="btn-primary w-full py-3.5 text-base" onClick={copy}>
        {copied === "ok" ? "コピーしました" : "先生に送る文章をコピーする"}
      </button>
      {copied && (
        <div className="space-y-1 rounded-xl bg-brand-50 p-4 text-sm leading-relaxed">
          {copied === "failed" && <p className="text-red-700">コピーできませんでした。下の文章を長押しして、コピーしてください。</p>}
          <p className="whitespace-pre-line break-words">{message}</p>
        </div>
      )}
    </div>
  );
}
