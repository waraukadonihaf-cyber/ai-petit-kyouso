import Link from "next/link";
import type { Role } from "@prisma/client";
import { currentUser, homeFor } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { EntryBox, EntryLink, EntryScreen, EntryTitle } from "./EntryScreen";
import { Icon } from "./Icons";
import { LoginForm } from "./LoginForm";

const TITLE: Record<Role, string> = { CLIENT: "おかえりなさい", SUPPORTER: "先生のログイン", OPS: "運営のログイン" };

/** 役割ごとの決まったログイン画面（/login・/login/sensei・/login/unei） */
export async function LoginScreen({ role }: { role: Role }) {
  const user = await currentUser();
  return (
    <EntryScreen role={role}>
      {role === "CLIENT" ? (
        <div aria-hidden className="bg-orb h-20 w-20" />
      ) : (
        <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-glow text-white">
          <Icon name={role === "OPS" ? "shield" : "chat"} className="h-7 w-7" />
        </span>
      )}
      <EntryTitle note={user ? `${user.name} さんとして、ログインしています。` : undefined}>{TITLE[role]}</EntryTitle>
      {user ? (
        <div className="space-y-3">
          <Link href={homeFor(user.role)} className="btn-primary h-13 w-full text-base">
            画面をひらく
          </Link>
          <form action={logout}>
            <button className="btn-secondary h-13 w-full text-base">ログアウトして、別の人で入る</button>
          </form>
        </div>
      ) : (
        <>
          <LoginForm role={role} />
          <section>
            <h2 className="mb-2 text-sm font-bold text-gray-600">入れないとき</h2>
            <EntryBox>
              <EntryLink href={`/login/first?as=${role}`}>はじめて使う</EntryLink>
              <EntryLink href={role === "OPS" ? "/setup" : `/login/forgot?as=${role}`}>IDやパスワードを忘れた</EntryLink>
            </EntryBox>
          </section>
        </>
      )}
    </EntryScreen>
  );
}
