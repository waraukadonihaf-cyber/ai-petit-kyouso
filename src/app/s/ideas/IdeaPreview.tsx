"use client";

import { useState } from "react";
import type { ShownIdea } from "@/lib/ideas";
import { TalkLink } from "@/components/TalkLink";
import { IdeaHomeRow } from "@/components/client/HomeRow";
import { IdeaRow } from "@/components/client/IdeaRow";
import { IdeaView } from "@/components/client/IdeaView";

/** 載せる前に、相談者からの見え方を確かめる。相談者の画面と同じ部品で出す */
export function IdeaPreview({ idea, no, by, dailyWord }: { idea: ShownIdea; no: number; by: string; dailyWord: string }) {
  const [at, setAt] = useState<"open" | "list" | "home">("open");
  return (
    <>
      <div className="grid grid-cols-3 rounded-full bg-brand-50 p-1 text-sm font-bold">
        {(
          [
            ["open", "開いたところ"],
            ["list", "一覧"],
            ["home", "ホーム"],
          ] as const
        ).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={at === k} onClick={() => setAt(k)} className={`rounded-full py-2.5 ${at === k ? "bg-fill text-on-fill" : "text-brand-700"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="theme-client relative isolate overflow-hidden rounded-3xl border border-gray-300 bg-canvas px-5 pb-6 text-gray-900">
        {at === "open" ? (
          <IdeaView idea={idea} by={by} />
        ) : at === "list" ? (
          <div className="pt-7">
            <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-80" />
            <p className="mb-4 text-[13px] font-medium">{by}の考え方</p>
            <IdeaRow idea={idea} no={no} />
          </div>
        ) : (
          <div className="pt-7">
            <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-80 [mask-image:linear-gradient(#000_60%,transparent)]" />
            <p className="text-[13px] font-medium">{by}の、今日のことば</p>
            <p className="phrase headline mt-2 line-clamp-3 text-[1.9rem] leading-[1.32]">{dailyWord}</p>
            <TalkLink className="my-4" />
            <div className="card px-5 py-1.5">
              <IdeaHomeRow idea={idea} by={by} waiting />
            </div>
          </div>
        )}
      </div>
      <p className="phrase text-center text-xs leading-relaxed text-gray-600">
        {at === "open"
          ? idea.kind === "VIDEO"
            ? "ここで再生して、中身も確かめられます"
            : "相談者が開いたときの画面です"
          : at === "list"
            ? "番号は、読む順番です。「読む順番を変える」から動かせます"
            : "相談の返事を待っている人のホームです。新しく載せたものは、7日間ここに出ます"}
      </p>
    </>
  );
}
