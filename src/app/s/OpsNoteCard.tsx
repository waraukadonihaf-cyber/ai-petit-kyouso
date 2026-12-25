"use client";

import { useState } from "react";
import { NOTE_MAX } from "@/lib/opsNoteText";
import { replyToOps } from "./actions";

/** 運営からのひとこと。その場で返事ができる */
export function OpsNoteCard({ body, when, replied }: { body: string; when: string; replied: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-xl bg-brand-50 p-4">
      <h2 className="text-xs font-bold text-brand-700">運営より・{when}</h2>
      <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{body}</p>
      {open ? (
        <form
          action={async (fd) => {
            await replyToOps(fd);
            setOpen(false);
          }}
          className="mt-3 space-y-2"
        >
          <textarea name="body" required autoFocus maxLength={NOTE_MAX} rows={3} aria-label="運営への返事" className="input" />
          <div className="flex gap-2">
            <button className="btn-primary px-5">送る</button>
            <button type="button" className="btn-secondary px-4" onClick={() => setOpen(false)}>
              やめる
            </button>
          </div>
        </form>
      ) : replied ? (
        <p className="mt-2 text-sm text-gray-700">返事を送りました</p>
      ) : (
        <button type="button" className="-mb-2 min-h-11 text-sm font-bold text-brand-700" onClick={() => setOpen(true)}>
          返事をする
        </button>
      )}
    </section>
  );
}
