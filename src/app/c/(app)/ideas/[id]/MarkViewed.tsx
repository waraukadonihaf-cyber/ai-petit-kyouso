"use client";

import { useEffect } from "react";
import { markIdeaSeen } from "../../../actions";

/** 実際に開いたときだけ「見た人」に数える（先読みでは数えない） */
export function MarkViewed({ ideaId }: { ideaId: string }) {
  useEffect(() => {
    markIdeaSeen(ideaId).catch(() => {});
  }, [ideaId]);
  return null;
}
