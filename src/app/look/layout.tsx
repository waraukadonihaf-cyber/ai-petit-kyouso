import Link from "next/link";
import { requireSalonUser } from "@/lib/auth";

/** 先生が、相談者に見える教材を確かめる。相談者の画面と同じ部品を使い、教材だけを出す */
export default async function LookLayout({ children }: LayoutProps<"/look">) {
  await requireSalonUser("SUPPORTER");
  return (
    <>
      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-[#0c1626] px-4 py-2 text-white">
        <p className="text-xs leading-snug sm:text-sm">
          相談者には、こう見えます
        </p>
        <Link href="/s/ideas" className="btn h-10 rounded-md bg-[#4aa3ff] px-4 text-[#0c1626] hover:bg-[#74b9ff]">
          先生の画面にもどる
        </Link>
      </div>
      <div className="relative isolate flex flex-1 flex-col">
        <div className="mx-auto w-full max-w-lg px-5 pb-16 pt-5">{children}</div>
      </div>
    </>
  );
}
