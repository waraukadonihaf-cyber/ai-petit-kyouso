import { currentUser } from "@/lib/auth";
import { serverTranscription, transcribe } from "@/lib/transcribe";
import { VoiceError, readVoiceForm } from "@/lib/voiceForm";

/** 先生の録音を文字にして返す（保存はしない。先生が確かめてから送る） */
export async function POST(req: Request) {
  const me = await currentUser();
  if (!me || me.role !== "SUPPORTER") return Response.json({ error: "ログインしてください" }, { status: 401 });
  if (!serverTranscription()) return Response.json({ error: "自動の文字起こしは設定されていません" }, { status: 503 });
  try {
    const { voice } = await readVoiceForm(req);
    return Response.json({ text: await transcribe(voice) });
  } catch (err) {
    if (err instanceof VoiceError) return Response.json({ error: err.message }, { status: 400 });
    console.error("[transcribe]", err);
    return Response.json({ error: "自動で文字にできませんでした。" }, { status: 502 });
  }
}
