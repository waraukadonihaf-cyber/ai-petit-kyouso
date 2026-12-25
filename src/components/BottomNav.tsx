"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icons";

export type NavItem = { href: string; label: string; icon: IconName; badge?: number; urgent?: boolean; also?: string[] };

/** スマホの下のメニュー。also は、その項目を選択中にするほかのページ。floating は相談者側の、浮かぶ形。最初の項目は、そのページと also だけで選択中にする */
export function BottomNav({ items, className = "", floating = false }: { items: NavItem[]; className?: string; floating?: boolean }) {
  const path = usePathname();
  const isOn = (n: NavItem, i: number) => (i === 0 ? path === n.href : path.startsWith(n.href)) || (n.also ?? []).some((p) => path.startsWith(p));

  if (floating) {
    return (
      <nav className={`pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center pb-[calc(1rem+env(safe-area-inset-bottom))] ${className}`}>
        <div className="glass pointer-events-auto bg-white/90! flex gap-0.5 rounded-full p-1.5">
          {items.map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isOn(n, i) ? "page" : undefined}
              className={`relative flex h-13 w-16 max-[359px]:w-14 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium ${isOn(n, i) ? "bg-fill text-on-fill" : "text-gray-600"}`}
            >
              <Icon name={n.icon} className="h-5 w-5" />
              {n.label}
              {!isOn(n, i) && <Badge item={n} />}
            </Link>
          ))}
        </div>
      </nav>
    );
  }

  return (
    <nav className={`fixed inset-x-0 bottom-0 z-10 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] ${className}`}>
      <div className="mx-auto flex max-w-lg">
        {items.map((n, i) => {
          const on = isOn(n, i);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${on ? "text-brand-700" : "text-gray-500"}`}
            >
              <Icon name={n.icon} />
              {n.label}
              <Badge item={n} />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function Badge({ item: n }: { item: NavItem }) {
  if (!n.badge) return null;
  return <span className={`absolute left-1/2 top-1 ml-1 min-w-4 rounded-full px-1 text-center text-[10px] leading-4 ${n.urgent ? "bg-red-600 text-white" : "bg-fill text-on-fill"}`}>{n.badge}</span>;
}
