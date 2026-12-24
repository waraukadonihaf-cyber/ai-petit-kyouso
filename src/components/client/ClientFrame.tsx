import Link from "next/link";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { CLIENT_BASE } from "@/lib/clientBase";

/** 相談者の画面の枠（上のサロン名と、下のメニュー） */
export function ClientFrame({ base, salonName, children }: { base: string; salonName: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
      <header className="flex items-center justify-between px-5 py-4">
        <Link href={base} className="font-medium">
          {salonName}
        </Link>
        {base === CLIENT_BASE ? (
          <Link href="/c/account" className="text-sm">
            設定
          </Link>
        ) : (
          <span className="text-sm">設定</span>
        )}
      </header>
      <div className="flex flex-1 flex-col px-5 pb-32">{children}</div>
      <BottomNav
        items={[
          { href: base, label: "ホーム", icon: "home" },
          { href: `${base}/chat`, label: "相談", icon: "chat" },
          { href: `${base}/ideas`, label: "考え方", icon: "file" },
          { href: `${base}/records`, label: "記録", icon: "book" },
          { href: `${base}/events`, label: "会える", icon: "calendar" },
        ]}
        floating
      />
    </div>
  );
}
