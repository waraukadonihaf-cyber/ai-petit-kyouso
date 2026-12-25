"use client";

import { useActionState, useEffect, useState } from "react";
import { Icon } from "@/components/Icons";
import { EventFields } from "./EventFields";
import { PersonPicker, type Person } from "./PersonPicker";
import { createSession, type EventFormState } from "./actions";

/**
 * 個別セッションを入れるフォーム。相手が1人だけ渡されたら（チャットから開いたとき）、選ぶ欄は出さない。
 * onDone があれば、入れたあとも同じ画面に残る。なければ予定の一覧にもどる
 */
export function SessionForm({ people, place, onDone }: { people: Person[]; place: string; onDone?: () => void }) {
  const [state, action, pending] = useActionState<EventFormState, FormData>(createSession, {});
  const [clientId, setClientId] = useState(people.length === 1 ? people[0].id : "");
  useEffect(() => {
    if (state.done) onDone?.();
    // 入れ終わったときに1回だけ呼ぶ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const name = people.find((p) => p.id === clientId)?.name;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="clientId" value={clientId} />
      {onDone && <input type="hidden" name="stay" value="1" />}
      {people.length > 1 && <PersonPicker people={people} value={clientId} onChange={setClientId} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <EventFields session typed={state.typed ?? { place }} />
      </div>
      {name && (
        <p className="flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-sm font-bold text-brand-800">
          <Icon name="eye" />
          {name}さんだけに見えます
        </p>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button className="btn-primary h-13 w-full text-base" disabled={pending || !clientId}>
        {pending ? "入れています…" : clientId ? "この予定を入れる" : "相手を選んでください"}
      </button>
    </form>
  );
}
