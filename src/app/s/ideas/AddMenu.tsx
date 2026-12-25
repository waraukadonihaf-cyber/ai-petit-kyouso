"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, type IconName } from "@/components/Icons";
import { SidePanel } from "@/components/SidePanel";

const WAYS: { href: string; icon: IconName; title: string; note: string }[] = [
  { href: "/s/ideas/new?kind=video", icon: "play", title: "動画", note: "YouTubeのリンクを貼るだけ" },
  { href: "/s/ideas/new?kind=file", icon: "up", title: "PDFや写真", note: "講座の資料、ワークシート、手書きのメモ" },
  { href: "/s/ideas/new", icon: "file", title: "文章を書く", note: "短い文章ひとつからで大丈夫です" },
  { href: "/s/ideas/new?voice=1", icon: "mic", title: "話して、文章にする", note: "話した言葉が、そのまま文章になります" },
];

/** 「＋ 入れる」。押すと、何を入れるかを選ぶ画面が出る */
export function AddMenu({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Icon name="plus" className="h-4 w-4" />
        入れる
      </button>
      {open && (
        <SidePanel label="何を入れますか？" onClose={() => setOpen(false)}>
          <h2 className="pr-10 text-xl font-bold">何を入れますか？</h2>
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
          <Link href="/s/ideas/hints" className="inline-flex min-h-11 items-center text-sm font-bold text-brand-700">
            何を書くか迷ったら、ヒントを見る
          </Link>
        </SidePanel>
      )}
    </>
  );
}
