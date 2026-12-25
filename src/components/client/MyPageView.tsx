import Link from "next/link";
import { logout } from "@/app/login/actions";
import { Icon } from "@/components/Icons";
import { CLIENT_BASE } from "@/lib/clientBase";
import { diagnosisAnswers } from "@/lib/diagnosis";

/** 相談者の「自分」。先生に伝わっていることは、本人が答えたものだけを出す（先生のメモなどは出さない） */
export function MyPageView({ base, name, diagnosis, supporterName, registered }: { base: string; name: string; diagnosis: unknown; supporterName: string; registered: boolean }) {
  const real = base === CLIENT_BASE;
  const answers = diagnosisAnswers(diagnosis);
  const row = "card flex items-center justify-between gap-3 px-5 py-4 text-[15px] font-medium";
  const loginLabel = registered ? "ID・パスワード" : "IDとパスワードを決める";
  const arrow = <Icon name="next" className="h-4.5 w-4.5 shrink-0 text-gray-500" />;
  return (
    <div className="space-y-4">
      <h1 className="headline break-words pt-2 text-3xl">{name}さん</h1>
      <section className="card p-5">
        <h2 className="phrase font-bold">{supporterName}に伝わっていること</h2>
        <p className="mt-1 text-xs text-gray-600">{answers.length > 0 ? "はじめの質問の答えです" : "まだ答えていません"}</p>
        {answers.length > 0 ? (
          <dl className="mt-3 divide-y divide-gray-100">
            {answers.map(({ label, answer }) => (
              <div key={label} className="py-2.5">
                <dt className="text-xs text-gray-600">{label === "いまの気持ち" ? "そのときの気持ち" : label}</dt>
                <dd className="mt-0.5 break-words text-[15px] font-medium">{answer}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <Link href={`${base}/start`} className="btn-primary mt-4 h-12 w-full">
            5つの質問に答える
          </Link>
        )}
      </section>
      {real ? (
        <>
          <Link href={`${base}/account/login`} className={row}>
            {loginLabel}
            {arrow}
          </Link>
          <form action={logout}>
            <button className="min-h-11 px-5 text-sm text-gray-700">ログアウト</button>
          </form>
        </>
      ) : (
        <div className={row}>
          {loginLabel}
          {arrow}
        </div>
      )}
    </div>
  );
}
