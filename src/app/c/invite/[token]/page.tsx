import { prisma } from "@/lib/db";
import { hashToken } from "@/lib/auth";
import { acceptInvite } from "../../actions";

const ERRORS: Record<string, string> = {
  "1": "名前を入れて、同意にチェックしてください。",
  id: "ログインIDは、半角の英数字（と . _ -）で3〜30文字にしてください。",
  pw: "パスワードは8文字以上で、確認用と同じものを入れてください。",
  taken: "このログインIDはほかの人が使っています。別のIDにしてください。",
};

export default async function InvitePage({ params, searchParams }: PageProps<"/c/invite/[token]">) {
  const { token } = await params;
  const { error } = await searchParams;
  const row = await prisma.loginToken.findUnique({ where: { tokenHash: hashToken(token) }, include: { salon: true } });
  const valid = row && row.purpose === "invite" && !row.usedAt && !row.revokedAt && row.expiresAt > new Date() && row.salon;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      {!valid ? (
        <div className="card space-y-2 text-sm">
          <h1 className="text-lg font-bold">このリンクは使えません</h1>
          <p>すでに使われたか、期限が切れています。招待してくれた先生に、もう一度リンクを送ってもらってください。</p>
        </div>
      ) : (
        <>
          <div>
            <p className="text-sm text-gray-500">ようこそ</p>
            <h1 className="font-serif text-3xl font-black">{row.salon!.name}</h1>
            <p className="mt-2 text-sm text-gray-600">
              ここでは、{row.salon!.supporterName}の考え方で、今日の気持ちを話せます。まずは呼ばれたい名前を教えてください。
            </p>
          </div>
          <form action={acceptInvite} className="card space-y-4">
            <input type="hidden" name="token" value={token} />
            <div>
              <label className="label" htmlFor="name">呼ばれたい名前（ニックネームでも大丈夫です）</label>
              <input id="name" name="name" required maxLength={30} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="loginId">ログインID（半角英数字 3〜30文字）</label>
              <input id="loginId" name="loginId" required autoComplete="username" className="input" placeholder="例：hanako" />
            </div>
            <div>
              <label className="label" htmlFor="password">パスワード（8文字以上）</label>
              <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="password2">パスワード（確認のためもう一度）</label>
              <input id="password2" name="password2" type="password" required minLength={8} autoComplete="new-password" className="input" />
            </div>
            <p className="text-xs text-gray-500">次からは、このIDとパスワードでログイン画面から入れます。</p>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="agree" required className="mt-1" />
              <span>
                相談の内容は、先生と運営が返信と安全のために読みます。身の危険があるときは、専門の窓口を案内することに同意します。
              </span>
            </label>
            {error && <p className="text-sm text-red-700">{ERRORS[String(error)] ?? ERRORS["1"]}</p>}
            <button className="btn-primary w-full">はじめる</button>
          </form>
        </>
      )}
    </main>
  );
}
