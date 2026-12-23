"use client";

import { useActionState, useState } from "react";

export type LinkResult = { link?: string; error?: string; note?: string };

/** ログインリンクや招待リンクを作るフォーム。できたリンクはこの画面で1回だけ表示する */
export function LinkForm({
  action,
  submitLabel,
  children,
}: {
  action: (prev: LinkResult, formData: FormData) => Promise<LinkResult>;
  submitLabel: string;
  children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [copied, setCopied] = useState(false);

  return (
    <form action={formAction} className="space-y-3">
      {children}
      <button className="btn-primary" disabled={pending}>
        {pending ? "作成中…" : submitLabel}
      </button>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state.link && (
        <div className="rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm">
          <p className="mb-2 font-medium">リンクができました。この画面を閉じると二度と表示されません。</p>
          {state.note && <p className="mb-2 text-gray-600">{state.note}</p>}
          <div className="flex gap-2">
            <input readOnly value={state.link} className="input font-mono text-xs" onFocus={(e) => e.target.select()} />
            <button
              type="button"
              className="btn-secondary shrink-0"
              onClick={async () => {
                await navigator.clipboard.writeText(state.link!);
                setCopied(true);
              }}
            >
              {copied ? "コピーしました" : "コピー"}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
