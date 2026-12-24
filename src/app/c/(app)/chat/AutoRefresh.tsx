"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** 先生の確認待ちがある間だけ、一定間隔で画面を更新する */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) router.refresh(); // 開いたまま忘れた画面を「使った」と数えない
    }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}
