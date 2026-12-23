import { VOICE_MAX_BYTES, VOICE_MAX_SEC, voiceMime, type VoiceInput } from "./voice";

export class VoiceError extends Error {}

/** 録音つきの送信内容を読み、大きさと形式を確かめる */
export async function readVoiceForm(req: Request): Promise<{ fd: FormData; voice: VoiceInput }> {
  // 本体を読み込む前に大きさで断る（サーバーのメモリを守る）
  const length = Number(req.headers.get("content-length") ?? NaN);
  if (!(length <= VOICE_MAX_BYTES + 64 * 1024)) throw new VoiceError("録音が大きすぎます。短く分けて送ってください。");
  const fd = await req.formData();
  const file = fd.get("audio");
  if (!(file instanceof File) || file.size === 0) throw new VoiceError("録音がありません。もう一度録音してください。");
  if (file.size > VOICE_MAX_BYTES) throw new VoiceError("録音が大きすぎます。短く分けて送ってください。");
  const mimeType = voiceMime(file.type);
  if (!mimeType) throw new VoiceError("この録音の形式には対応していません。");
  const sec = Math.round(Number(fd.get("durationSec")));
  return {
    fd,
    voice: {
      mimeType,
      durationSec: Number.isFinite(sec) ? Math.min(Math.max(sec, 1), VOICE_MAX_SEC) : 1,
      data: new Uint8Array(await file.arrayBuffer()),
    },
  };
}
