"use client";

import Link from "next/link";
import { useActionState } from "react";
import { EVENT_KINDS } from "@/lib/platform";
import { EventFields } from "./EventFields";
import { createEvent } from "./actions";

/** 予定を出すフォーム。日時がまちがっていても、書いたものは残す */
export function NewEvent() {
  const [state, action, pending] = useActionState(createEvent, {});
  const typed = state.typed ?? {};
  return (
    <section className="card space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">予定を出す</h2>
        <Link href="/s/events" className="p-1 text-sm text-gray-600 underline">
          やめる
        </Link>
      </div>
      <p className="text-sm text-gray-600">座談会や個別セッションの枠を出すと、相談者が「会える」画面から申し込めます。</p>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <form action={action} className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">種類</label>
          <select key={typed.kind} name="kind" className="input" defaultValue={typed.kind ?? "ROUNDTABLE"}>
            {Object.entries(EVENT_KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <EventFields typed={typed} />
        <p className="text-xs text-gray-500 sm:col-span-2">個別セッションは定員を1にすると、1人が申し込んだ時点で埋まります。</p>
        <div className="sm:col-span-2">
          <button className="btn-primary" disabled={pending}>
            {pending ? "出しています…" : "出す"}
          </button>
        </div>
      </form>
    </section>
  );
}
