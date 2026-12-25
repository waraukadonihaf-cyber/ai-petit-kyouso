import Link from "next/link";
import { MyLoginRows } from "@/app/account/MyLoginRows";
import { Icon } from "@/components/Icons";
import { baseUrl, loginPathFor, requireSalonUser } from "@/lib/auth";
import { CLIENT_BASE } from "@/lib/clientBase";

export default async function ClientLoginPage() {
  const me = await requireSalonUser("CLIENT");
  return (
    <div className="space-y-4">
      <Link href={`${CLIENT_BASE}/account`} className="-ml-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium">
        <Icon name="back" />
        自分
      </Link>
      <h1 className="headline text-3xl">ID・パスワード</h1>
      <MyLoginRows loginId={me.loginId} hasPassword={!!me.passwordHash} url={`${baseUrl()}${loginPathFor(me.role)}`} />
    </div>
  );
}
