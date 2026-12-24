"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icons";
import { InitialFace } from "./InitialFace";

/** PCの左メニューのいちばん下に出す、自分の名前。押すと「自分のID・パスワード」を開く */
export function AccountCard({ name, href }: { name: string; href: string }) {
  const on = usePathname() === href;
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 ${on ? "bg-brand-100" : "hover:bg-gray-50"}`}>
      <InitialFace name={name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{name} さん</span>
        <span className="block whitespace-nowrap text-xs font-bold text-brand-700">自分のID・パスワード</span>
      </span>
      <Icon name="next" className="h-4 w-4 text-brand-700" />
    </Link>
  );
}
