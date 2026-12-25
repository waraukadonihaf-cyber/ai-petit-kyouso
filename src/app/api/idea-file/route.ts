import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { UploadError, readUpload } from "@/lib/upload";
import { PDF, type ShownFile } from "@/lib/ideas";

const MAX_STORED = 20; // 1つの投稿に置いておけるファイル（外したものをふくむ）

/** 先生が、考え方に付けるPDF・写真を登録する */
export async function POST(req: Request) {
  const me = await currentUser();
  if (me?.role !== "SUPPORTER" || !me.salonId) return Response.json({ error: "ログインしてください" }, { status: 401 });
  try {
    const { fd, file } = await readUpload(req);
    const idea = await prisma.idea.findFirst({
      where: { id: String(fd.get("ideaId") ?? ""), salonId: me.salonId },
      select: { id: true, kind: true, _count: { select: { files: true } } },
    });
    if (!idea) return Response.json({ error: "見つかりませんでした。一覧からもう一度開いてください。" }, { status: 404 });
    // 資料のほかは、サムネイルの画像だけを付けられる
    if (idea.kind !== "FILE" && file.mimeType === PDF) return Response.json({ error: "写真や画像をえらんでください。" }, { status: 400 });
    if (idea._count.files >= MAX_STORED) return Response.json({ error: "これ以上は足せません。少し時間をおいてお試しください。" }, { status: 400 });
    const saved = await prisma.ideaFile.create({ data: { ...file, size: file.data.length, ideaId: idea.id, salonId: me.salonId }, select: { id: true } });
    const { name, mimeType, pages } = file;
    const shown: ShownFile = { id: saved.id, name, mimeType, pages, hasCover: mimeType !== PDF || file.cover !== null };
    return Response.json({ file: shown });
  } catch (err) {
    if (err instanceof UploadError) return Response.json({ error: err.message }, { status: 400 });
    console.error("[idea-file]", err);
    return Response.json({ error: "保存できませんでした。もう一度お試しください。" }, { status: 500 });
  }
}
