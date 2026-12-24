import Link from "next/link";
import { prisma } from "@/lib/db";
import { EntryEnd, EntryScreen, EntryTitle } from "@/components/EntryScreen";
import { ErrorLine } from "@/components/LoginFields";
import { recoverOperator, setupFirstOperator } from "./actions";
import { SecretForm } from "./SecretForm";

export default async function SetupPage({ searchParams }: PageProps<"/setup">) {
  const { error } = await searchParams; // 先に読むことで、毎回リクエスト時に描画される
  const first = (await prisma.user.count({ where: { role: "OPS" } })) === 0;

  return (
    <EntryScreen role="OPS">
      <EntryTitle note={first ? "最初の運営アカウントを作ります。つぎの画面で、IDとパスワードを決めます。" : "合言葉と名前で確かめてから、新しいパスワードを決めます。"}>
        {first ? "はじめの設定" : "運営のパスワードを忘れたとき"}
      </EntryTitle>
      {!process.env.SETUP_SECRET && <ErrorLine>サーバーに SETUP_SECRET が設定されていません。</ErrorLine>}
      <SecretForm action={first ? setupFirstOperator : recoverOperator} first={first} error={error ? "合言葉か名前が違います。" : undefined} />
      {!first && (
        <>
          <p className="phrase text-sm leading-relaxed text-gray-600">合言葉がわからないときは、ほかの運営に「ログインリンクを出し直してください」と頼んでも入れます。</p>
          <EntryEnd>
            <Link href="/login/unei" className="inline-block p-2 text-sm font-bold text-brand-700">
              ログイン画面へもどる
            </Link>
          </EntryEnd>
        </>
      )}
    </EntryScreen>
  );
}
