"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** 先生の画面のメニュー（PCの左側・スマホの「メニュー」ページ） */
export function SideNav({ items }: { items: { href: string; label: string; badge?: number }[] }) {
  const path = usePathname();
  return (
    <nav className="space-y-0.5">
      {items.map((n) => {
        const on = n.href === "/s" ? path === "/s" : path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? "page" : undefined}
            className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-bold ${on ? "bg-brand-100 text-brand-700" : "text-gray-800 hover:bg-gray-50"}`}
          >
            {n.label}
            {(n.badge ?? 0) > 0 && <span className="text-brand-700">{n.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
