"use client";

import { useActionState, useEffect, useRef } from "react";
import { Icon } from "@/components/Icons";
import { sendConsult } from "../../actions";

export function ChatForm() {
  const [state, action, pending] = useActionState(sendConsult, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!pending && !state.error) ref.current?.reset();
  }, [pending, state]);

  return (
    <form ref={ref} action={action} className="space-y-2">
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <div className="glass flex items-end gap-2 rounded-[2rem] p-2 pl-5">
        <textarea
          name="body"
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
