import Link from "next/link";
import type { Role } from "@prisma/client";
import { loginPathFor } from "@/lib/auth";
import { roleFrom } from "@/components/AskForLink";
import { EntryEnd, EntryScreen, EntryTitle } from "@/components/EntryScreen";

const HOW: Record<Role, { link: string; lost: string }> = {
  CLIENT: { link: "先生から届いた招待リンクを開いてください。名前と、IDとパスワードを決めると、使いはじめられます。", lost: "リンクが見つからないときは、先生に「招待リンクを送ってください」と伝えてください。" },
  SUPPORTER: { link: "運営から届いたログインリンクを開いてください。IDとパスワードを決めると、使いはじめられます。", lost: "リンクが見つからないときは、運営に「ログインリンクを送ってください」と伝えてください。" },
  OPS: { link: "ほかの運営から届いたログインリンクを開いてください。IDとパスワードを決めると、使いはじめられます。", lost: "リンクが見つからないときは、ほかの運営に「ログインリンクを送ってください」と伝えてください。" },
};

export default async function FirstTimePage({ searchParams }: PageProps<"/login/first">) {
  const role = roleFrom((await searchParams).as) ?? "CLIENT";
  return (
    <EntryScreen role={role}>
      <EntryTitle note={HOW[role].link}>はじめて使うとき</EntryTitle>
      <p className="phrase rounded-2xl bg-brand-50 p-4 text-[15px] leading-relaxed">{HOW[role].lost}</p>
      <EntryEnd>
        <Link href={loginPathFor(role)} className="inline-block p-2 text-sm font-bold text-brand-700">
          ログイン画面へもどる
        </Link>
      </EntryEnd>
    </EntryScreen>
  );
}
