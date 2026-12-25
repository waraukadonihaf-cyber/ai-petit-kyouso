"use client";

import { useActionState } from "react";
import { Icon } from "@/components/Icons";
import { EventFields } from "../EventFields";
import { MemoTag } from "../Tags";
import { updateEvent } from "../actions";

/** これからの予定を直すフォーム。who は、日時を変えたときに知らせが届く人。だれもいなければ空 */
export function EditEvent({ id, saved, who }: { id: string; saved: Record<string, string>; who: string }) {
  const [state, action, pending] = useActionState(updateEvent, {});
  const typed = state.typed ?? saved;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value={saved.kind} />
      <div className="grid gap-3 sm:grid-cols-2">
        <EventFields typed={typed} session={saved.kind === "SESSION"} />
      </div>
      {who && (
        <p className="flex items-center gap-2.5 rounded-xl bg-amber-50 p-3.5 text-sm leading-relaxed text-amber-900">
          <Icon name="bell" />
          日時を変えると、{who}の画面に「日時が変わりました」と出ます。
        </p>
      )}
      <section className="space-y-2 rounded-xl bg-gray-100 p-4">
        <label className="flex items-center justify-between gap-2 font-bold" htmlFor="memo">
          自分用
          <MemoTag />
        </label>
        <textarea id="memo" name="memo" rows={3} maxLength={4000} defaultValue={typed.memo} className="input" placeholder="話すこと・気づいたこと" />
      </section>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button className="btn-primary h-13 w-full text-base" disabled={pending}>
        {pending ? "保存しています…" : "保存する"}
      </button>
    </form>
  );
}
