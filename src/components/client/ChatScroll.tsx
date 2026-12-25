"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Icon } from "@/components/Icons";
import { CHAT_HEAD_ID, NEW_REPLY_ID } from "./chatIds";

const page = () => document.documentElement;
const fromBottom = () => page().scrollHeight - window.innerHeight - window.scrollY;
const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });

/** 開いたとき。新しい返事があればその書き出しへ、なければいちばん下へ */
function jumpToNewest() {
  const line = document.getElementById(NEW_REPLY_ID);
  // 上に止まっている見出しに、かくれない所で止める
  const head = document.getElementById(CHAT_HEAD_ID)?.getBoundingClientRect().height ?? 0;
  jump(line ? line.getBoundingClientRect().top + window.scrollY - head - 24 : page().scrollHeight);
}

/**
 * 相談の画面を、新しい話から開き、上に送ると古い話を足す（よくあるトークアプリと同じ動き）。
 * 古い話が上に増えても、読んでいた場所は動かさない。
 */
export function ChatScroll({ firstId, lastId, lastIsMine, olderHref }: { firstId: string; lastId: string; lastIsMine: boolean; olderHref: string | null }) {
  const router = useRouter();
  const top = useRef<HTMLDivElement>(null);
  const seen = useRef({ firstId, lastId, fromBottom: 0 });
  const opened = useRef(false);

  // 開いたとき。画面の切り替えで上にもどされたあとに、下へ送る
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      jumpToNewest();
      second = requestAnimationFrame(() => {
        jumpToNewest();
        opened.current = true;
      });
    });
    const remember = () => (seen.current.fromBottom = fromBottom());
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      window.removeEventListener("scroll", remember);
    };
  }, []);

  useLayoutEffect(() => {
    const before = seen.current;
    if (before.lastId !== lastId) {
      if (lastIsMine || before.fromBottom < 200) jump(page().scrollHeight);
    } else if (before.firstId !== firstId) {
      jump(page().scrollHeight - window.innerHeight - before.fromBottom);
    }
    seen.current = { firstId, lastId, fromBottom: fromBottom() };
  }, [firstId, lastId, lastIsMine]);

  useEffect(() => {
    if (!olderHref || !top.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && opened.current) router.replace(olderHref, { scroll: false });
      },
      { rootMargin: "300px 0px 0px" },
    );
    io.observe(top.current);
    return () => io.disconnect();
  }, [olderHref, router]);

  return (
    <div ref={top}>
      {olderHref && (
        <button type="button" onClick={() => router.replace(olderHref, { scroll: false })} className="mx-auto flex min-h-11 items-center gap-1 text-xs text-gray-600">
          <Icon name="up" className="h-4 w-4" />
          前の話を見る
        </button>
      )}
    </div>
  );
}
