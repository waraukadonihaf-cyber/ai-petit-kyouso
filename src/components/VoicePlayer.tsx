import { fmtDuration } from "@/lib/voice";

/** 音声メッセージの再生。文字起こしは、この下に本文として出す */
export function VoicePlayer({ messageId, durationSec, hasText }: { messageId: string; durationSec: number; hasText: boolean }) {
  return (
    <div className="mb-1">
      <p className="mb-1 text-xs text-stone-500">音声メッセージ（{fmtDuration(durationSec)}）</p>
      <audio controls preload="none" src={`/api/voice/${messageId}`} className="h-10 w-64 max-w-full" />
      {hasText && <p className="mt-2 text-xs text-stone-500">文字起こし</p>}
    </div>
  );
}
