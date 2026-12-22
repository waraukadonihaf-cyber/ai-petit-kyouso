// 音声メッセージの決まりごと（画面とサーバーの両方で使う）

export const VOICE_MAX_SEC = 180; // 1件3分まで
export const VOICE_MAX_BYTES = 4 * 1024 * 1024;
/** 文字起こしなしで送ったときに本文へ入れる文。一覧・AIの履歴・記録にもこのまま出る */
export const VOICE_ONLY_TEXT = "（音声メッセージ）";

export type VoiceInput = { mimeType: string; durationSec: number; data: Uint8Array<ArrayBuffer> };

const TYPES: Record<string, string> = { "audio/mp4": "m4a", "audio/webm": "webm", "audio/ogg": "ogg" };

/** "audio/webm;codecs=opus" → "audio/webm"。扱わない形式は null */
export function voiceMime(type: string): string | null {
  const base = type.split(";")[0].trim().toLowerCase();
  return base in TYPES ? base : null;
}

export function voiceExt(mimeType: string): string {
  return TYPES[mimeType] ?? "webm";
}

export function fmtDuration(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

/** Range ヘッダーを読む。iPhone の Safari は、これに応えないと音声を再生しない */
export function parseRange(header: string | null, size: number): { start: number; end: number } | "invalid" | null {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start >= size || start > end ? "invalid" : { start, end };
}
