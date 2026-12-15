"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendConsult } from "../../actions";

export function ChatForm() {
  const [state, action, pending] = useActionState(sendConsult, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!pending && !state.error) ref.current?.reset();
  }, [pending, state]);

  return (
    <form ref={ref} action={action} className="space-y-2">
      <textarea name="body" rows={3} required className="input" placeholder="いま、どんなことがありましたか？" />
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "送っています…" : "送る"}
      </button>
    </form>
  );
}
