"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, type IconName } from "@/components/Icons";
import { SidePanel } from "@/components/SidePanel";

const WAYS: { href: string; icon: IconName; title: string; note: string }[] = [
  { href: "/s/ideas/new?voice=1", icon: "mic", title: "話して、文章にする", note: "話した言葉が、そのまま文章になります" },
  { href: "/s/ideas/new", icon: "file", title: "文章を書く", note: "短い文章ひとつからで大丈夫です" },
  { href: "/s/ideas/new?kind=file", icon: "up", title: "PDFや写真を載せる", note: "ワークシートや、手書きのメモも" },
  { href: "/s/ideas/new?kind=video", icon: "play", title: "動画を載せる", note: "YouTubeのリンクを貼るだけ" },
];

/** 「＋ 載せる」。押すと、何を載せるかを選ぶ画面が出る */
export function AddMenu({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Icon name="plus" className="h-4 w-4" />
        載せる
      </button>
      {open && (
        <SidePanel label="何を載せますか？" onClose={() => setOpen(false)}>
          <h2 className="pr-10 text-xl font-bold">何を載せますか？</h2>
          <ul className="divide-y divide-gray-200">
            {WAYS.map((w) => (
              <li key={w.href}>
                <Link href={w.href} className="flex min-h-18 items-center gap-3.5 py-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                    <Icon name={w.icon} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{w.title}</span>
                    <span className="mt-0.5 block text-xs text-gray-600">{w.note}</span>
                  </span>
                  <Icon name="next" className="h-4 w-4 text-gray-400" />
                </Link>
              </li>
            ))}
          </ul>
        </SidePanel>
      )}
    </>
  );
}
