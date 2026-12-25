import type { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";

/** 相談者の画面の枠（下のメニュー）。unread は、まだ読んでいない返事の数 */
export function ClientFrame({ base, unread = 0, children }: { base: string; unread?: number; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
      <div className="flex flex-1 flex-col px-5 pb-32 pt-5">{children}</div>
      <BottomNav
        items={[
          { href: `${base}/chat`, label: "相談", icon: "chat", also: [`${base}/chat/`], badge: unread, urgent: true },
          { href: `${base}/events`, label: "セッション", icon: "calendar" },
          { href: `${base}/ideas`, label: "教材", icon: "file" },
          { href: `${base}/account`, label: "自分", icon: "person" },
        ]}
        floating
      />
    </div>
  );
}
