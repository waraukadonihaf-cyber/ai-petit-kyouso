import { describe, expect, it } from "vitest";
import { fmtDuration, parseRange, voiceMime } from "@/lib/voice";
import { VoiceError, readVoiceForm } from "@/lib/voiceForm";

function request(file: File | null, headers: Record<string, string> = { "content-length": "1000" }) {
  const fd = new FormData();
  if (file) fd.append("audio", file);
  fd.append("durationSec", "12.4");
  return new Request("http://localhost/api/voice", { method: "POST", body: fd, headers });
}

describe("音声メッセージ", () => {
  it("録音の形式をそろえ、扱わない形式は断る", () => {
    expect(voiceMime("audio/webm;codecs=opus")).toBe("audio/webm");
    expect(voiceMime("audio/mp4")).toBe("audio/mp4");
    expect(voiceMime("text/html")).toBeNull();
  });

  it("長さを 分:秒 で表す", () => {
    expect(fmtDuration(5)).toBe("0:05");
    expect(fmtDuration(125)).toBe("2:05");
  });

  it("Range を読む（iPhoneの再生に必要）", () => {
    expect(parseRange(null, 100)).toBeNull();
    expect(parseRange("bytes=0-1", 100)).toEqual({ start: 0, end: 1 });
    expect(parseRange("bytes=50-", 100)).toEqual({ start: 50, end: 99 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=0-999", 100)).toEqual({ start: 0, end: 99 });
    expect(parseRange("bytes=100-", 100)).toBe("invalid");
  });

  it("録音を読み取る", async () => {
    const { voice } = await readVoiceForm(request(new File(["abc"], "v.webm", { type: "audio/webm;codecs=opus" })));
    expect(voice.mimeType).toBe("audio/webm");
    expect(voice.durationSec).toBe(12);
    expect(voice.data.length).toBe(3);
  });

  it("空・音声以外・大きすぎる・大きさ不明は断る", async () => {
    const ok = new File(["abc"], "v.webm", { type: "audio/webm" });
    await expect(readVoiceForm(request(null))).rejects.toThrow(VoiceError);
    await expect(readVoiceForm(request(new File(["<b>"], "a.html", { type: "text/html" })))).rejects.toThrow(VoiceError);
    await expect(readVoiceForm(request(ok, { "content-length": "99999999" }))).rejects.toThrow("大きすぎます");
    await expect(readVoiceForm(request(ok, {}))).rejects.toThrow(VoiceError);
  });
});
