"use client";

import { useEffect } from "react";

/** 開いたときと新しい1通が増えたときに、いちばん新しいやりとりまで動かす */
export function ScrollToEnd({ lastId }: { lastId: string }) {
  useEffect(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  }, [lastId]);
  return null;
}
