"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** 先生の確認待ちがある間だけ、一定間隔で画面を更新する */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}
