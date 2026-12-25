"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Icon } from "@/components/Icons";
import { sendConsult } from "../../actions";

/** initial は「考え方」のページから来たときの書き出し。送れたときだけ空に戻す */
export function ChatForm({ initial = "", aboutId }: { initial?: string; aboutId?: string }) {
  const [text, setText] = useState(initial);
  const [error, setError] = useState("");
  const [pending, startSending] = useTransition();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    setError("");
    startSending(async () => {
      const r = await sendConsult({}, fd).catch(() => ({ error: "送れませんでした。電波を確かめて、もう一度送ってください。書いた文は残っています。" }));
      if (r?.error) setError(r.error);
      else setText("");
    });
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      {aboutId && <input type="hidden" name="about" value={aboutId} />}
      {error && (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      <div className="glass flex items-end gap-2 rounded-[2rem] p-2 pl-5">
        <textarea
          name="body"
          value={text}
          onChange={(e) => setText(e.target.value)}
          readOnly={pending}
          rows={2}
          required
          aria-label="相談の内容"
          className="max-h-60 flex-1 resize-none bg-transparent py-2 text-base outline-none [field-sizing:content]"
          placeholder="いま、どんなことがありましたか？"
        />
        <button className="btn-primary h-12 w-12 px-0" disabled={pending} aria-label={pending ? "送っています" : "送る"}>
          <Icon name="up" />
        </button>
      </div>
    </form>
  );
}
