import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icons";

/** 1つ奥の画面の見出し。左の矢印でもどる */
export function BackHead({ href, title, children }: { href: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center gap-1">
      <Link href={href} aria-label="もどる" className="-ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100">
        <Icon name="back" />
      </Link>
      <h1 className="min-w-0 flex-1 text-xl font-bold">{title}</h1>
      {children}
    </div>
  );
}
