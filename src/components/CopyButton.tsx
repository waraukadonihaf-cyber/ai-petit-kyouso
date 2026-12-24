"use client";

import { useState } from "react";

/** 押すと text をコピーするボタン */
export function CopyButton({ text, label = "コピー", className = "btn-secondary px-4 py-2" }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"ok" | "failed" | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("failed");
    }
  }

  return (
    <button type="button" className={className} onClick={copy} aria-live="polite">
      {state === "ok" ? "コピーしました" : state === "failed" ? "長押しでコピー" : label}
    </button>
  );
}
