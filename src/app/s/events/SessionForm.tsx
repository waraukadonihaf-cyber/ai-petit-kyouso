"use client";

import { useActionState, useEffect, useState } from "react";
import { Icon } from "@/components/Icons";
import { ToneFace } from "@/components/ToneFace";
import { EventFields } from "./EventFields";
import { createSession, type EventFormState } from "./actions";

export type Person = { id: string; name: string };

/** これより多いと、顔のならびではなく、名前の一覧から選ぶ */
const FACES_MAX = 6;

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
      {people.length > 1 && people.length <= FACES_MAX && (
        <div role="group" aria-label="だれと">
          <p className="label">だれと</p>
          <div className="grid grid-cols-3 gap-2">
            {people.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === clientId}
                onClick={() => setClientId(p.id)}
                className={`flex min-w-0 flex-col items-center gap-2 rounded-xl border px-1 py-3 text-sm font-bold ${p.id === clientId ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600" : "border-gray-200 bg-white"}`}
              >
                <ToneFace name={p.name} tone="ok" size="sm" />
                <span className="max-w-full truncate">{p.name}さん</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {people.length > FACES_MAX && (
        <div>
          <label className="label" htmlFor="ev-client">だれと</label>
          <select id="ev-client" value={clientId} onChange={(e) => setClientId(e.target.value)} className="input">
            <option value="">選んでください</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}さん
              </option>
            ))}
          </select>
        </div>
      )}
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
