import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { PHOTO_MAX_BYTES, isJpeg } from "@/lib/photo";

async function mySalonId(): Promise<string | null> {
  const me = await currentUser();
  return me?.role === "SUPPORTER" ? me.salonId : null;
}

/** 先生が自分のサロンの写真を登録する（本文はJPEGそのもの） */
export async function POST(req: Request) {
  const salonId = await mySalonId();
  if (!salonId) return Response.json({ error: "ログインしてください" }, { status: 401 });
  // 読み込む前に大きさで断る（サーバーのメモリを守る）
  const length = Number(req.headers.get("content-length") ?? NaN);
  if (!(length <= PHOTO_MAX_BYTES)) return Response.json({ error: "写真が大きすぎます。" }, { status: 400 });
  const data = new Uint8Array(await req.arrayBuffer());
  if (data.length > PHOTO_MAX_BYTES || !isJpeg(data)) {
    return Response.json({ error: "この写真は使えませんでした。別の写真でお試しください。" }, { status: 400 });
  }
  const photo = { mimeType: "image/jpeg", data };
  await prisma.salonPhoto.upsert({ where: { salonId }, create: { salonId, ...photo }, update: photo });
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}

export async function DELETE() {
  const salonId = await mySalonId();
  if (!salonId) return Response.json({ error: "ログインしてください" }, { status: 401 });
  await prisma.salonPhoto.deleteMany({ where: { salonId } });
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
