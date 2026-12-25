import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icons";

/** 相談者の「自分」。名前と、ID・パスワード（children）。悩み診断にまだ答えていない人には、その入口も出す */
export function MyPageView({ name, startHref, children }: { name: string; startHref?: string; children: ReactNode }) {
  return (
    <div className="space-y-5">
      <h1 className="headline break-words pt-2 text-3xl">{name}さん</h1>
      {startHref && (
        <Link href={startHref} className="card flex items-center justify-between gap-3 px-5 py-4">
          <span>
            <span className="block text-xs text-gray-600">あなたのことを知るために</span>
            <span className="mt-0.5 block text-[15px] font-medium">かんたん悩み診断に答える</span>
          </span>
          <Icon name="next" className="h-4.5 w-4.5 shrink-0 text-gray-500" />
        </Link>
      )}
      {children}
    </div>
  );
}
