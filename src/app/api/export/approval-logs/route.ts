import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { approvalLogsCsv } from "@/lib/csv";

// 運営は全サロン、先生は自分のサロンだけ
export async function GET() {
  const user = await currentUser();
  if (!user || (user.role !== "OPS" && user.role !== "SUPPORTER")) {
    return new Response("ログインしてください", { status: 401 });
  }
  const where = user.role === "OPS" ? {} : { salonId: user.salonId ?? "-" };
  const rows = await prisma.approvalLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { actor: true, salon: true, holdItem: { include: { client: true, message: true } } },
  });
  const date = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  return new Response(approvalLogsCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="approval-logs-${date}.csv"`,
    },
  });
}
