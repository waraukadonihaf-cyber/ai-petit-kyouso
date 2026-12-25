import { MyLoginRows } from "@/app/account/MyLoginRows";
import { logout } from "@/app/login/actions";
import { MyPageView } from "@/components/client/MyPageView";
import { baseUrl, loginPathFor, requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";

export default async function ClientAccountPage() {
  const me = await requireSalonUser("CLIENT");
  return (
    <MyPageView name={me.name} startHref={me.diagnosis ? undefined : `${CLIENT_BASE}/start`}>
      <MyLoginRows loginId={me.loginId} hasPassword={!!me.passwordHash} url={`${baseUrl()}${loginPathFor(me.role)}`} />
      <form action={logout}>
        <button className="btn-secondary">ログアウト</button>
      </form>
    </MyPageView>
  );
}
