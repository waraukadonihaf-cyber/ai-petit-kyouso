import Link from "next/link";
import { redirect } from "next/navigation";
import type { User } from "@prisma/client";
import { accountPathFor, baseUrl, currentUser, homeFor, loginPathFor } from "@/lib/auth";
import { CopyButton } from "@/components/CopyButton";
import { EntryBox, EntryEnd, EntryRow, EntryScreen, EntryTitle, LoginUrl } from "@/components/EntryScreen";
import { Icon } from "@/components/Icons";
import { RegisterSteps } from "@/components/RegisterSteps";
import { registerLogin } from "./actions";
import { ResetForm } from "./ResetForm";

/** ログインリンクで入ったあとの画面。はじめての登録、パスワードの決め直し、できあがり */
export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const { reset, done } = await searchParams;
  const me = await currentUser();
  if (!me) redirect("/login");

  if (!me.loginId || !me.passwordHash) {
    return (
      <EntryScreen role={me.role}>
        <RegisterSteps action={registerLogin} end={<Skip href={homeFor(me.role)}>あとで決める</Skip>} />
      </EntryScreen>
    );
  }
  if (done === "first" || done === "reset") return <Finished me={me} loginId={me.loginId} title={done === "first" ? "登録できました" : "パスワードを変えました"} />;
  if (!reset) redirect(accountPathFor(me.role));

  return (
    <EntryScreen role={me.role}>
      <EntryTitle note="前のパスワードは使えなくなります。ログインIDは、いまのままです。">新しいパスワードを決めてください</EntryTitle>
      <ResetForm loginId={me.loginId} end={<Skip href={homeFor(me.role)}>変えずに進む</Skip>} />
    </EntryScreen>
  );
}

function Skip({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-block p-2 text-sm font-bold text-brand-700">
      {children}
    </Link>
  );
}

function Finished({ me, loginId, title }: { me: User; loginId: string; title: string }) {
  const url = `${baseUrl()}${loginPathFor(me.role)}`;
  const go = {
    CLIENT: { href: me.diagnosis ? "/c" : "/c/start", label: me.diagnosis ? "ホームへ進む" : "はじめる" },
    SUPPORTER: { href: "/s", label: "先生の画面へ進む" },
    OPS: { href: "/admin", label: "管理画面へ進む" },
  }[me.role];
  return (
    <EntryScreen role={me.role}>
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
        <Icon name="check" className="h-8 w-8" />
      </span>
      <EntryTitle note="つぎからは、下のページを開いて、IDとパスワードを入れてください。">{title}</EntryTitle>
      <EntryBox>
        <EntryRow title="ログインID" value={loginId} />
        <EntryRow title="ログインするページ" value={<LoginUrl url={url} />} side={<CopyButton text={url} className="btn-soft px-4 py-2" />} />
      </EntryBox>
      <p className="phrase text-sm leading-relaxed text-gray-600">パスワードはここには出ません。忘れたときは、ログイン画面の「IDやパスワードを忘れた」から決め直せます。</p>
      <EntryEnd>
        <Link href={go.href} className="btn-primary h-13 w-full text-base">
          {go.label}
        </Link>
      </EntryEnd>
    </EntryScreen>
  );
}
