"use client";

import { useEffect } from "react";
import { markChatSeen } from "../../actions";

/** 実際に開いたときだけ、ここまでの返事を「見た」にする（先読みでは変えない） */
export function MarkChatSeen({ lastId }: { lastId: string }) {
  useEffect(() => {
    markChatSeen(lastId).catch(() => {});
  }, [lastId]);
  return null;
}
