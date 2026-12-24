import { prisma } from "@/lib/db";
import { hashToken } from "@/lib/auth";
import { EntryBox, EntryLink, EntryScreen, EntryTitle } from "@/components/EntryScreen";
import { RegisterSteps } from "@/components/RegisterSteps";
import { acceptInvite } from "../../actions";

export default async function InvitePage({ params }: PageProps<"/c/invite/[token]">) {
  const { token } = await params;
  const row = await prisma.loginToken.findUnique({ where: { tokenHash: hashToken(token) }, include: { salon: true } });
  const valid = row && row.purpose === "invite" && !row.usedAt && !row.revokedAt && row.expiresAt > new Date() && row.salon;

  return (
    <EntryScreen role="CLIENT">
      {valid ? (
        <RegisterSteps action={acceptInvite} invite={{ token, salonName: row.salon!.name }} />
      ) : row?.usedAt ? (
        <>
          <EntryTitle note="登録したときのIDとパスワードで、ログインしてください。">この招待リンクは、登録がすんでいます</EntryTitle>
          <EntryBox>
            <EntryLink href="/login">ログイン画面へ</EntryLink>
          </EntryBox>
        </>
      ) : (
        <EntryTitle note="期限が切れたか、止められています。招待してくれた先生に、もう一度リンクを送ってもらってください。">このリンクは、もう使えません</EntryTitle>
      )}
    </EntryScreen>
  );
}
