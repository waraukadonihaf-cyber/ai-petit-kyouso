import { AskForLink, roleFrom } from "@/components/AskForLink";

/** 期限切れ・止められたログインリンクを開いたとき */
export default async function ExpiredLinkPage({ searchParams }: PageProps<"/login/expired">) {
  const role = roleFrom((await searchParams).as);
  return <AskForLink role={role} title="このリンクは、もう使えません" note={() => "リンクの期限が切れたか、止められています。新しいリンクをもらえば、入れます。"} />;
}
