"use client";

import { useEffect } from "react";
import { markEntriesSeen } from "./actions";

/** 予定の画面を実際に開いたときだけ、申し込みのお知らせを「見た」にする */
export function MarkSeen() {
  useEffect(() => {
    markEntriesSeen().catch(() => {});
  }, []);
  return null;
}
