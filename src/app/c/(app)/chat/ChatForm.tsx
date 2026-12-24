"use client";

import { useActionState, useEffect, useRef } from "react";
import { Icon } from "@/components/Icons";
import { sendConsult } from "../../actions";

const NOT_SENT: { error?: string } = {};

/** initial は「考え方」のページから来たときの書き出し。送ったあとは空に戻す */
export function ChatForm({ initial = "", aboutId }: { initial?: string; aboutId?: string }) {
  const [state, action, pending] = useActionState(sendConsult, NOT_SENT);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!pending && state !== NOT_SENT && !state.error && ref.current) ref.current.value = "";
  }, [pending, state]);

  return (
    <form action={action} className="space-y-2">
      {aboutId && <input type="hidden" name="about" value={aboutId} />}
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <div className="glass flex items-end gap-2 rounded-[2rem] p-2 pl-5">
        <textarea
          ref={ref}
          name="body"
          defaultValue={initial}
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
