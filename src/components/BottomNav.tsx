"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icons";

export type NavItem = { href: string; label: string; icon: IconName; badge?: number };

/** スマホの下のメニュー。最初の項目（ホーム）は、そのページだけで選択中にする */
export function BottomNav({ items, className = "" }: { items: NavItem[]; className?: string }) {
  const path = usePathname();
  return (
    <nav className={`fixed inset-x-0 bottom-0 z-10 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] ${className}`}>
      <div className="mx-auto flex max-w-lg">
        {items.map((n, i) => {
          const on = i === 0 ? path === n.href : path.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${on ? "text-brand-700" : "text-gray-500"}`}
            >
              <Icon name={n.icon} />
              {n.label}
              {(n.badge ?? 0) > 0 && (
                <span className="absolute left-1/2 top-1 ml-1 min-w-4 rounded-full bg-fill px-1 text-center text-[10px] leading-4 text-on-fill">{n.badge}</span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
