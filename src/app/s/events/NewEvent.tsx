"use client";

import Link from "next/link";
import { useActionState } from "react";
import { EventFields } from "./EventFields";
import { createEvent } from "./actions";

/** 座談会（みんな向け）を出すフォーム。いまは画面に入口を出さず、/s/events?new=all でだけ開く。日時がまちがっていても、書いたものは残す */
export function NewEvent() {
  const [state, action, pending] = useActionState(createEvent, {});
  const typed = state.typed ?? {};
  return (
    <section className="card space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">座談会を出す</h2>
        <Link href="/s/events" className="p-1 text-sm text-gray-600 underline">
          やめる
        </Link>
      </div>
      <p className="text-sm text-gray-600">座談会を出すと、相談者みんなの画面に出て、申し込めるようになります。</p>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <form action={action} className="grid gap-3 sm:grid-cols-2">
        <EventFields typed={typed} />
        <div className="sm:col-span-2">
          <button className="btn-primary" disabled={pending}>
            {pending ? "出しています…" : "出す"}
          </button>
        </div>
      </form>
    </section>
  );
}
