"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

/** 「新しい返事」の線の id。開いたときに、ここまで送る */
export const NEW_REPLY_ID = "new-reply";

const FirstUnread = createContext<string | undefined>(undefined);

/** 開いたときに、まだ読んでいなかった最初の返事を覚えておく。読んだ印が付いても、開いている間は線を消さない */
export function FirstUnreadKeeper({ id, children }: { id?: string; children: ReactNode }) {
  const [opened] = useState(id);
  return <FirstUnread value={opened}>{children}</FirstUnread>;
}

export function NewReplyLine({ messageId }: { messageId: string }) {
  if (useContext(FirstUnread) !== messageId) return null;
  return (
    <p id={NEW_REPLY_ID} className="flex items-center gap-3 text-xs font-bold text-brand-700">
      <span className="h-px flex-1 bg-brand-400" />
      新しい返事
      <span className="h-px flex-1 bg-brand-400" />
    </p>
  );
}
