import Link from "next/link";
import type { Role } from "@prisma/client";
import { loginPathFor } from "@/lib/auth";
import { CopyButton } from "./CopyButton";
import { EntryEnd, EntryScreen, EntryTitle } from "./EntryScreen";

/** ログインリンクを出し直してもらう相手 */
const WHO: Record<Role, string> = { CLIENT: "先生", SUPPORTER: "運営", OPS: "ほかの運営" };
const MESSAGE = "ログインできなくなりました。ログインリンクを出し直してください。";

/** ?as= で受け取った役割。わからないものは null */
export function roleFrom(as: string | string[] | undefined): Role | null {
  return as === "CLIENT" || as === "SUPPORTER" || as === "OPS" ? as : null;
}

/** 人にログインリンクを出してもらうときの、やることを順番に出す画面 */
export function AskForLink({ role, title, note }: { role: Role | null; title: string; note: (who: string) => string }) {
  const who = role ? WHO[role] : "リンクを送ってくれた人";
  return (
    <EntryScreen role={role ?? "CLIENT"}>
      <EntryTitle note={note(who)}>{title}</EntryTitle>
      <ol className="space-y-5">
        <Step n={1} title={`この文章を、${who}に送る`}>
          <p className="mt-3 rounded-2xl bg-brand-50 p-4 text-[15px] leading-relaxed">{MESSAGE}</p>
          <CopyButton text={MESSAGE} label="文章をコピーする" className="btn-primary mt-3 h-13 w-full text-base" />
        </Step>
        <Step n={2} title="届いたリンクを開く" />
        <Step n={3} title="新しいパスワードを決める" />
      </ol>
      <EntryEnd>
        <Link href={loginPathFor(role ?? "CLIENT")} className="inline-block p-2 text-sm font-bold text-brand-700">
          ログイン画面へもどる
        </Link>
      </EntryEnd>
    </EntryScreen>
  );
}

function Step({ n, title, children }: { n: number; title: string; children?: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-fill text-sm font-bold text-on-fill">{n}</span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="font-bold">{title}</p>
        {children}
      </div>
    </li>
  );
}
