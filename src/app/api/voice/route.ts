import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { resolveHold } from "@/lib/approval";
import { refreshDigestLater } from "@/lib/digest";
import { attachId } from "@/lib/ideaData";
import { VOICE_ONLY_TEXT } from "@/lib/voice";
import { VoiceError, readVoiceForm } from "@/lib/voiceForm";

/** 先生の音声メッセージを相談者へ送る。holdItemId があれば、確認待ちへの返信として扱う */
export async function POST(req: Request) {
  const me = await currentUser();
  if (!me || me.role !== "SUPPORTER" || !me.salonId) {
    return Response.json({ error: "ログインしてください" }, { status: 401 });
  }
  try {
    const { fd, voice } = await readVoiceForm(req);
    const clientId = String(fd.get("clientId") ?? "");
    const holdItemId = String(fd.get("holdItemId") ?? "");
    const text = String(fd.get("text") ?? "").trim().slice(0, 4000);
    const ideaId = String(fd.get("ideaId") ?? "");

    if (holdItemId) {
      const sentTo = await resolveHold({
        holdItemId,
        actorId: me.id,
        salonId: me.salonId,
        choice: "OWN",
        text,
        ideaId,
        openedAt: Number(fd.get("openedAt") ?? 0),
        voice,
      });
      refreshDigestLater(sentTo);
    } else {
      const client = await prisma.user.findFirst({ where: { id: clientId, salonId: me.salonId, role: "CLIENT" } });
      if (!client) return Response.json({ error: "見つかりません" }, { status: 404 });
      await prisma.message.create({
        data: {
          salonId: me.salonId,
          clientId: client.id,
          sender: "SUPPORTER",
          body: text || VOICE_ONLY_TEXT,
          ideaId: await attachId(me.salonId, ideaId),
          voice: { create: voice },
        },
      });
      refreshDigestLater(client.id);
    }
    revalidatePath("/s", "layout");
    return Response.json({ ok: true });
  } catch (err) {
    if (err instanceof VoiceError) return Response.json({ error: err.message }, { status: 400 });
    console.error("[voice]", err);
    const already = err instanceof Error && err.message.includes("対応済み");
    return Response.json(
      { error: already ? "この相談はもう対応済みです" : "送れませんでした。もう一度お試しください。" },
      { status: already ? 409 : 500 },
    );
  }
}
