"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icons";

export type SideNavItem = {
  href: string;
  label: string;
  badge?: number;
  icon?: IconName;
  urgent?: boolean; // 数字を赤く出す
  heading?: string; // この項目の上に出す小見出し
  also?: string[]; // この項目を選択中にする、ほかのページ
};

/** 先生・運営の画面のメニュー（PCの左側・スマホの「メニュー」ページ）。ホーム（/s と /admin）は、そのページだけで選択中にする */
export function SideNav({ items }: { items: SideNavItem[] }) {
  const path = usePathname();
  return (
    <nav className="space-y-0.5">
      {items.map((n) => {
        const on = n.href === "/s" || n.href === "/admin" ? path === n.href : [n.href, ...(n.also ?? [])].some((p) => path.startsWith(p));
        return (
          <div key={n.href}>
            {n.heading && <p className="px-3 pb-1 pt-5 text-xs text-gray-500">{n.heading}</p>}
            <Link
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold ${on ? "bg-brand-100 text-brand-700" : "text-gray-800 hover:bg-gray-50"}`}
            >
              {n.icon && <Icon name={n.icon} className="h-4.5 w-4.5 text-brand-700" />}
              {n.label}
              {(n.badge ?? 0) > 0 && (
                <span className={`ml-auto ${n.urgent ? "badge bg-red-100 text-red-800" : "text-brand-700"}`}>{n.badge}</span>
              )}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
