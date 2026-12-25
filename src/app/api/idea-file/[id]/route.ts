import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";

/** 考え方に付けたPDF・写真。先生は自分のサロンのもの、相談者は見せてもらっているものだけ開ける */
export async function GET(req: Request, ctx: RouteContext<"/api/idea-file/[id]">) {
  const { id } = await ctx.params;
  const me = await currentUser();
  const notFound = () => new Response("見つかりません", { status: 404 });
  if (!me?.salonId || (me.role !== "SUPPORTER" && me.role !== "CLIENT")) return notFound();
  const wantCover = new URL(req.url).searchParams.has("cover");
  const info = await prisma.ideaFile.findFirst({
    where: { id, salonId: me.salonId },
    select: { name: true, mimeType: true, idea: { select: { publishedAt: true, fileIds: true, thumbFileId: true } } },
  });
  if (!info) return notFound();
  if (me.role === "CLIENT" && !(info.idea.publishedAt && (info.idea.fileIds.includes(id) || info.idea.thumbFileId === id))) return notFound();

  const coverOfPdf = wantCover && info.mimeType === "application/pdf";
  const bytes = coverOfPdf
    ? (await prisma.ideaFile.findUnique({ where: { id }, select: { cover: true } }))?.cover
    : (await prisma.ideaFile.findUnique({ where: { id }, select: { data: true } }))?.data;
  if (!bytes) return notFound();
  return new Response(bytes, {
    headers: {
      "Content-Type": coverOfPdf ? "image/jpeg" : info.mimeType,
      "Content-Length": String(bytes.length),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(info.name)}`,
      // 見せるのをやめたあとに、端末に残ったものが出ないようにする
      "Cache-Control": me.role === "CLIENT" ? "private, no-cache" : "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
