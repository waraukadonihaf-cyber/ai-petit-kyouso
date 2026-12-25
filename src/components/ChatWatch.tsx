"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const EVERY_MS = 4000;

/**
 * 開いたままの画面に、新しいメッセージを出す。stamp は、いま出ている内容の印（chatStamp）。
 * つながることを確かめてから更新するので、電波が切れても書きかけの文は消えない。
 */
export function ChatWatch({ stamp }: { stamp: string }) {
  const router = useRouter();
  useEffect(() => {
    let checking = false;
    async function check() {
      if (document.hidden || checking) return; // 開いたまま忘れた画面を「使った」と数えない
      checking = true;
      try {
        const res = await fetch("/api/chat-stamp", { cache: "no-store" });
        if (res.ok && ((await res.json()) as { stamp: string }).stamp !== stamp) router.refresh();
      } catch {
        // 電波が切れている。次の回でまた確かめる
      } finally {
        checking = false;
      }
    }
    const t = setInterval(check, EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", check);
    };
  }, [router, stamp]);
  return null;
}
