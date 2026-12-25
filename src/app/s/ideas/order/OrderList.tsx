"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { IdeaCard } from "@/lib/ideaData";
import { BottomBar } from "@/components/BottomBar";
import { Icon } from "@/components/Icons";
import { IdeaNo, IdeaThumb } from "@/components/IdeaThumb";
import { saveOrder } from "../actions";

/** つかんで上下に動かして、読む順番を決める。キーボードでは↑↓キーで動かす */
export function OrderList({ ideas }: { ideas: IdeaCard[] }) {
  const router = useRouter();
  const [list, setList] = useState(ideas);
  const [held, setHeld] = useState("");
  const [error, setError] = useState("");
  const [saving, start] = useTransition();
  const ul = useRef<HTMLUListElement>(null);

  function move(id: string, to: number) {
    setList((now) => {
      const from = now.findIndex((i) => i.id === id);
      if (to < 0 || to >= now.length || to === from) return now;
      const next = now.filter((i) => i.id !== id);
      next.splice(to, 0, now[from]);
      return next;
    });
  }
  /** 指の高さにある行へ動かす */
  function drag(id: string, y: number) {
    const rows = Array.from(ul.current?.children ?? []);
    const from = list.findIndex((i) => i.id === id);
    const at = rows.findIndex((r) => y < r.getBoundingClientRect().bottom);
    const to = at < 0 ? rows.length - 1 : at;
    if (to === from) return;
    // 行の高さがちがうとき、行ったり来たりしないように、相手のまん中をこえてから入れかえる
    const box = rows[to].getBoundingClientRect();
    if (to > from ? y > box.top + box.height / 2 : y < box.top + box.height / 2) move(id, to);
  }

  return (
    <>
      <p className="phrase text-sm leading-relaxed text-gray-700">相談者には、上から順に出ます。右の印をつかんで動かすと、番号（No.）も付け直されます。</p>
      <ul ref={ul} className="divide-y divide-gray-100 rounded-xl border border-gray-200">
        {list.map((i, n) => (
          <li key={i.id} className={`flex items-center gap-3 py-2.5 pl-3 first:rounded-t-xl last:rounded-b-xl ${held === i.id ? "relative z-10 rounded-xl bg-brand-50 shadow-lg" : "bg-white"}`}>
            <IdeaThumb idea={i} className="w-19" />
            <div className="min-w-0 flex-1">
              <IdeaNo no={n + 1} />
              <p className="phrase mt-0.5 line-clamp-2 break-words text-sm font-bold leading-snug">{i.title}</p>
            </div>
            <button
              type="button"
              aria-label={`${i.title}の順番を動かす。いま${n + 1}番目。上下の矢印キーで動かせます`}
              className="flex h-14 w-13 shrink-0 cursor-grab touch-none items-center justify-center text-gray-500"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setHeld(i.id);
              }}
              onPointerMove={(e) => held === i.id && drag(i.id, e.clientY)}
              onPointerUp={() => setHeld("")}
              onPointerCancel={() => setHeld("")}
              onKeyDown={(e) => {
                if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                e.preventDefault();
                move(i.id, n + (e.key === "ArrowUp" ? -1 : 1));
              }}
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
          </li>
        ))}
      </ul>
      <BottomBar>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="button"
          className="btn-primary h-13 w-full text-base"
          disabled={saving}
          onClick={() =>
            start(async () => {
              setError("");
              try {
                await saveOrder(list.map((i) => i.id));
                router.push("/s/ideas?saved=order");
              } catch {
                setError("保存できませんでした。もう一度お試しください。");
              }
            })
          }
        >
          {saving ? "保存しています…" : "この順番にする"}
        </button>
      </BottomBar>
    </>
  );
}
