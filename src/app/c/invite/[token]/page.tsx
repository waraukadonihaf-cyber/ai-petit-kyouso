import { prisma } from "@/lib/db";
import { hashToken } from "@/lib/auth";
import { acceptInvite } from "../../actions";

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
            <p className="text-sm text-stone-500">ようこそ</p>
            <h1 className="text-xl font-bold">{row.salon!.name}</h1>
            <p className="mt-2 text-sm text-stone-600">
              ここでは、{row.salon!.supporterName}の考え方で、いつでも相談できます。まずは呼ばれたい名前を教えてください。
            </p>
          </div>
          <form action={acceptInvite} className="card space-y-4">
            <input type="hidden" name="token" value={token} />
            <div>
              <label className="label" htmlFor="name">呼ばれたい名前（ニックネームでも大丈夫です）</label>
              <input id="name" name="name" required maxLength={30} className="input" />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="agree" required className="mt-1" />
              <span>
                相談の内容は、先生と運営が返信と安全のために読みます。身の危険があるときは、専門の窓口を案内することに同意します。
              </span>
            </label>
            {error && <p className="text-sm text-red-700">名前を入れて、同意にチェックしてください。</p>}
            <button className="btn-primary w-full">はじめる</button>
          </form>
        </>
      )}
    </main>
  );
}
