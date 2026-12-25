import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth";
import { sendReply } from "@/lib/approval";
import { VoiceError, readVoiceForm } from "@/lib/voiceForm";

/** 先生の音声メッセージを相談者へ送る。holdIds の確認待ちへの返信として扱い、空なら追加の1通になる */
export async function POST(req: Request) {
  const me = await currentUser();
  if (!me || me.role !== "SUPPORTER" || !me.salonId) {
    return Response.json({ error: "ログインしてください" }, { status: 401 });
  }
  try {
    const { fd, voice } = await readVoiceForm(req);
    await sendReply({
      salonId: me.salonId,
      actorId: me.id,
      clientId: String(fd.get("clientId") ?? ""),
      holdIds: fd.getAll("holdIds").map(String),
      text: String(fd.get("text") ?? ""),
      from: "own",
      ideaId: String(fd.get("ideaId") ?? ""),
      openedAt: Number(fd.get("openedAt") ?? 0),
      voice,
    });
    revalidatePath("/s", "layout");
    return Response.json({ ok: true });
  } catch (err) {
    if (err instanceof VoiceError) return Response.json({ error: err.message }, { status: 400 });
    console.error("[voice]", err);
    const already = err instanceof Error && err.message.includes("対応済み");
    return Response.json(
      { error: already ? "この相談はもう対応済みです。画面を開き直してください" : "送れませんでした。もう一度お試しください。" },
      { status: already ? 409 : 500 },
    );
  }
}
