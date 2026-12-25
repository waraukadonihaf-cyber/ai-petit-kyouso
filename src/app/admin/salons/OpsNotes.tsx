"use client";

import { useState } from "react";
import { NOTE_MAX, noteIdea } from "@/lib/opsNoteText";
import type { SalonStatus } from "@/lib/salonStatus";
import { agoLabel, daysSince } from "@/lib/time";
import { markOpsNotesRead, sendOpsNote } from "../actions";
import type { SalonCare } from "./SalonPanel";

/** 先生へのひとことと、先生からの返事 */
export function OpsNotes({ salon, care }: { salon: Pick<SalonStatus, "id" | "supporterName">; care: SalonCare }) {
  const idea = noteIdea(care.support);
  // この7日にもう送っていれば、同じような文を続けて送らないように空にしておく
  const [body, setBody] = useState(() => (care.notes.some((n) => n.fromOps && daysSince(n.createdAt) < 7) ? "" : idea));
  const [sent, setSent] = useState(false);
  const unread = care.notes.some((n) => !n.fromOps && !n.readAt);

  return (
    <section className="space-y-3">
      <h3 className="font-bold">{salon.supporterName}へ、ひとこと</h3>
      {care.notes.length > 0 && (
        <ul className="space-y-2 text-sm">
          {care.notes.map((n) => (
            <li key={n.id} className={`rounded-xl px-4 py-3 ${n.fromOps ? "bg-gray-100" : "bg-brand-50"}`}>
              <p className="text-xs text-gray-600">
                {n.fromOps ? "運営" : salon.supporterName}・{agoLabel(n.createdAt)}
                {!n.fromOps && !n.readAt && <span className="ml-2 font-bold text-brand-700">新しい返事</span>}
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">{n.body}</p>
            </li>
          ))}
        </ul>
      )}
      {unread && (
        <form action={markOpsNotesRead}>
          <input type="hidden" name="salonId" value={salon.id} />
          <button className="btn-secondary px-4">読みました</button>
        </form>
      )}
      <form
        action={async (fd) => {
          await sendOpsNote(fd);
          setBody("");
          setSent(true);
        }}
        className="space-y-2"
      >
        <input type="hidden" name="salonId" value={salon.id} />
        <textarea
          name="body"
          required
          rows={5}
          maxLength={NOTE_MAX}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setSent(false);
          }}
          aria-label={`${salon.supporterName}へのひとこと`}
          className="input"
        />
        {!body && !sent && (
          <button type="button" className="min-h-11 text-sm font-bold text-brand-700 underline" onClick={() => setBody(idea)}>
            用意した文を入れる
          </button>
        )}
        <p className="text-xs leading-relaxed text-gray-600">{body === idea && "記録の数字から用意した文です。このまま送れます。"}先生のホームの上のほうに、7日間出ます。</p>
        <button className="btn-primary w-full">送る</button>
        {sent && (
          <p role="status" className="text-center text-sm font-bold text-brand-700">
            送りました
          </p>
        )}
      </form>
    </section>
  );
}
