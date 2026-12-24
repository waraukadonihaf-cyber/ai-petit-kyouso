import Link from "next/link";
import { Icon } from "./Icons";

/** 「今日の気持ちを話す」。入力欄のような形で浮かぶ、相談者側のいちばん大事なボタン。href がなければ、見た目だけ（先生が見る見本） */
export function TalkLink({ href, label = "今日の気持ちを話す", className = "" }: { href?: string; label?: string; className?: string }) {
  const box = `glass group flex h-[66px] w-full items-center justify-between rounded-full pl-6 pr-2 font-medium text-gray-900 ${className}`;
  const inner = (
    <>
      {label}
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-fill text-on-fill transition group-hover:bg-fill-hover">
        <Icon name="up" />
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={box}>
      {inner}
    </Link>
  ) : (
    <div className={box}>{inner}</div>
  );
}
