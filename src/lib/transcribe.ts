import { voiceExt, type VoiceInput } from "./voice";

/** サーバー側の文字起こしが使えるか。キーが無ければ、ブラウザの機能か手入力になる */
export function serverTranscription(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export async function transcribe(voice: VoiceInput): Promise<string> {
  const fd = new FormData();
  fd.append("model", process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-transcribe");
  fd.append("languages[]", "ja");
  fd.append("file", new Blob([voice.data], { type: voice.mimeType }), `voice.${voiceExt(voice.mimeType)}`);
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: fd,
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`文字起こしに失敗しました（${res.status}）：${(await res.text()).slice(0, 300)}`);
  const json = (await res.json()) as { text?: string };
  return (json.text ?? "").trim();
}
