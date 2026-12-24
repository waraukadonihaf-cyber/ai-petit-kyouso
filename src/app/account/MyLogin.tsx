import type { User } from "@prisma/client";
import { baseUrl, loginPathFor } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { MyLoginRows } from "./MyLoginRows";

/** 「自分のID・パスワード」の中身。相談者・先生・運営の、それぞれの画面の中に出す */
export function MyLogin({ me, title = "自分のID・パスワード" }: { me: User; title?: string }) {
  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">{title}</h1>
      <MyLoginRows loginId={me.loginId} hasPassword={!!me.passwordHash} url={`${baseUrl()}${loginPathFor(me.role)}`} />
      <form action={logout}>
        <button className="btn-secondary">ログアウト</button>
      </form>
    </div>
  );
}
