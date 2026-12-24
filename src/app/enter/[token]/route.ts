import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { baseUrl, hashToken, startSession } from "@/lib/auth";

// スタッフ（先生・運営）用のログインリンク。期限内なら何度でも使える。
export async function GET(_req: NextRequest, ctx: RouteContext<"/enter/[token]">) {
  const { token } = await ctx.params;
  const row = await prisma.loginToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  const valid = row && row.purpose === "staff" && row.user && !row.revokedAt && row.expiresAt > new Date();
  if (!valid || !row.user) {
    return NextResponse.redirect(`${baseUrl()}/login/expired${row?.user ? `?as=${row.user.role}` : ""}`);
  }
  await prisma.loginToken.update({ where: { id: row.id }, data: { usedAt: new Date() } });
  await startSession(row.user.id);
  // リンクで入ったら、IDとパスワードを決める（決め直す）画面へ
  return NextResponse.redirect(`${baseUrl()}/account${row.user.passwordHash ? "?reset=1" : "?first=1"}`);
}
