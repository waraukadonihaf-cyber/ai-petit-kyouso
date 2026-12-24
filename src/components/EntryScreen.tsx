import Link from "next/link";
import type { Role } from "@prisma/client";
import { Icon } from "./Icons";

/** ログイン・登録まわりの、1画面に1つのことだけを出す枠。相談者は相談者側の色、ほかは先生・運営側の色 */
export function EntryScreen({ role, children }: { role: Role; children: React.ReactNode }) {
  return (
    <div className={`flex flex-1 flex-col bg-canvas text-gray-900 ${role === "CLIENT" ? "" : "theme-staff"}`}>
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-6 pb-8 pt-12 md:min-h-0 md:py-20">{children}</main>
    </div>
  );
}

export function EntryTitle({ children, note }: { children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div>
      <h1 className="phrase text-[26px] font-bold leading-snug">{children}</h1>
      {note && <p className="phrase mt-2 text-[15px] leading-relaxed text-gray-700">{note}</p>}
    </div>
  );
}

/** スマホでは画面のいちばん下、PCではすぐ下に出すボタンなど */
export function EntryEnd({ children }: { children: React.ReactNode }) {
  return <div className="mt-auto space-y-2 text-center md:mt-2">{children}</div>;
}

/** 線で区切って並べる箱 */
export function EntryBox({ children }: { children: React.ReactNode }) {
  return <div className="divide-y divide-gray-200 overflow-hidden rounded-card border border-gray-200 bg-white">{children}</div>;
}

export function EntryLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex min-h-15 items-center justify-between gap-3 px-4 py-3 text-[15px] font-bold hover:bg-gray-50">
      {children}
      <Icon name="next" className="h-4 w-4 text-gray-400" />
    </Link>
  );
}

export function EntryRow({ title, value, side, icon }: { title: string; value: React.ReactNode; side?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex min-h-17 items-center gap-3 px-4 py-3">
      {icon}
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold">{title}</p>
        <p className="mt-0.5 text-sm text-gray-600 wrap-anywhere">{value}</p>
      </div>
      {side}
    </div>
  );
}

/** ログインするページのURL。長いので、/login の前で折り返せるようにする */
export function LoginUrl({ url }: { url: string }) {
  const [host, path] = url.replace(/^https?:\/\//, "").split(/(?=\/login)/);
  return (
    <>
      {host}
      <wbr />
      {path}
    </>
  );
}
