"use client";

import Link from "next/link";
import { useActionState } from "react";
import { EVENT_KINDS } from "@/lib/platform";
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
        <div>
          <label className="label">タイトル</label>
          <input name="title" defaultValue={typed.title} className="input" placeholder="例：オンライン座談会" />
        </div>
        <div>
          <label className="label">日時（日本時間）</label>
          <input type="datetime-local" name="startsAt" defaultValue={typed.startsAt} required className="input" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">時間（分）</label>
            <input type="number" name="durationMin" defaultValue={typed.durationMin ?? 60} min={10} max={600} className="input" />
          </div>
          <div>
            <label className="label">定員（0は上限なし）</label>
            <input type="number" name="capacity" defaultValue={typed.capacity ?? 0} min={0} max={1000} className="input" />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="label">参加方法（申し込んだ人だけに見えます。ZoomのURLや場所など）</label>
          <input name="place" defaultValue={typed.place} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">当日の内容（相談者にも見えます）</label>
          <textarea name="note" defaultValue={typed.note} rows={3} className="input" placeholder="例：前半はお話、後半は質問の時間です" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">持ち物・準備（相談者にも見えます）</label>
          <input name="bring" defaultValue={typed.bring} className="input" placeholder="例：飲み物、書くもの" />
        </div>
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
