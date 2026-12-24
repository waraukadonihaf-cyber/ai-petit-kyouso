import { AskForLink, roleFrom } from "@/components/AskForLink";

export default async function ForgotPage({ searchParams }: PageProps<"/login/forgot">) {
  const role = roleFrom((await searchParams).as) ?? "CLIENT";
  return <AskForLink role={role} title="IDやパスワードを忘れたとき" note={(who) => `${who}から新しいリンクをもらうと、決め直せます。`} />;
}
