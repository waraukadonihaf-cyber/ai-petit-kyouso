"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { VOICE_MAX_SEC, fmtDuration, voiceExt, voiceMime } from "@/lib/voice";

type Phase = "idle" | "starting" | "recording" | "transcribing" | "review" | "sending";

// ブラウザの音声認識（型定義がまだ無いので、使うところだけ書く）
type Recognition = {
  lang: string;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: (track?: MediaStreamTrack) => void;
  stop: () => void;
  abort: () => void;
};

/**
 * 録音しながら文字にできるのは、PCのChrome系だけ。
 * スマホで同時に使うと、録音のほうが止まったり無音になったりするので使わない。
 */
function browserRecognition(): Recognition | null {
  const ua = navigator.userAgent;
  if (/Android|Mobile/.test(ua) || !/Chrome\//.test(ua)) return null;
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

export function VoiceRecorder({
  clientId,
  holdItemId,
  openedAt,
  serverTranscription,
}: {
  clientId: string;
  holdItemId?: string;
  openedAt?: number;
  serverTranscription: boolean;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [clip, setClip] = useState<{ blob: Blob; url: string; sec: number } | null>(null);

  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const alive = useRef(true);

  function release() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }

  // 画面を離れたら、必ずマイクを止める
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recognition.current?.abort();
      release();
    };
  }, []);
  useEffect(() => {
    if (clip) return () => URL.revokeObjectURL(clip.url);
  }, [clip]);

  async function start() {
    setError("");
    setSent(false);
    setText("");
    setClip(null);
    setSeconds(0);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("このブラウザでは録音できません。SafariかChromeで開いてください。");
      return;
    }
    setPhase("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) return s.getTracks().forEach((t) => t.stop());
      stream.current = s;
      // iPhoneでもAndroidでも再生できる形式を優先する
      const mimeType = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/mp4"].find((t) =>
        MediaRecorder.isTypeSupported(t),
      );
      const rec = new MediaRecorder(s, { mimeType, audioBitsPerSecond: 48_000 });
      recorder.current = rec;
      const chunks: Blob[] = [];
      const startedAt = Date.now();
      let heard = "";
      let recognitionDone: Promise<void> = Promise.resolve();

      const sr = serverTranscription ? null : browserRecognition();
      if (sr) {
        recognition.current = sr;
        sr.lang = "ja-JP";
        sr.continuous = true;
        sr.onresult = (e) => {
          heard = Array.from(e.results, (r) => r[0].transcript).join("");
        };
        recognitionDone = new Promise((resolve) => {
          sr.onend = () => resolve();
        });
        try {
          sr.start(s.getAudioTracks()[0]);
        } catch {
          recognitionDone = Promise.resolve();
        }
      }

      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = async () => {
        release();
        if (!alive.current) return;
        const sec = Math.min(VOICE_MAX_SEC, Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
        const type = voiceMime(rec.mimeType || chunks[0]?.type || "") ?? "audio/webm";
        const blob = new Blob(chunks, { type });
        if (!blob.size) {
          setPhase("idle");
          setError("録音できませんでした。マイクを確かめて、もう一度お試しください。");
          return;
        }
        setClip({ blob, url: URL.createObjectURL(blob), sec });
        setPhase("transcribing");
        if (serverTranscription) {
          const r = await post("/api/voice/transcribe", form(blob, sec));
          if (r.error) setError(`${r.error}下の欄に入力するか、文字なしで送れます。`);
          heard = r.text ?? "";
        } else if (sr) {
          sr.stop();
          await Promise.race([recognitionDone, new Promise((r) => setTimeout(r, 3000))]);
        }
        if (!alive.current) return;
        setText(heard);
        setPhase("review");
      };

      rec.start();
      setPhase("recording");
      timer.current = setInterval(() => {
        const sec = Math.floor((Date.now() - startedAt) / 1000);
        setSeconds(sec);
        if (sec >= VOICE_MAX_SEC && rec.state === "recording") rec.stop();
      }, 250);
    } catch (err) {
      release();
      setPhase("idle");
      setError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "マイクが許可されていません。ブラウザの設定でマイクを許可してください。"
          : "録音を始められませんでした。マイクを確かめてください。",
      );
    }
  }

  function form(blob: Blob, sec: number): FormData {
    const fd = new FormData();
    fd.append("audio", blob, `voice.${voiceExt(blob.type)}`);
    fd.append("durationSec", String(sec));
    return fd;
  }

  async function post(url: string, body: FormData): Promise<{ error?: string; text?: string }> {
    try {
      const res = await fetch(url, { method: "POST", body });
      const json = (await res.json()) as { error?: string; text?: string };
      return res.ok ? json : { error: json.error ?? "うまくいきませんでした。" };
    } catch {
      return { error: "通信できませんでした。" };
    }
  }

  async function send() {
    if (!clip) return;
    setError("");
    setPhase("sending");
    const fd = form(clip.blob, clip.sec);
    fd.append("clientId", clientId);
    fd.append("text", text);
    if (holdItemId) fd.append("holdItemId", holdItemId);
    if (openedAt) fd.append("openedAt", String(openedAt));
    const r = await post("/api/voice", fd);
    if (r.error) {
      setError(r.error);
      setPhase("review");
      return;
    }
    if (holdItemId) {
      router.push("/s/queue?done=1");
    } else {
      setClip(null);
      setText("");
      setPhase("idle");
      setSent(true);
    }
    router.refresh();
  }

  return (
    <div className="space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-3">
      <p className="label">声で送る（3分まで）</p>

      {(phase === "idle" || phase === "starting") && (
        <button type="button" className="btn-secondary" onClick={start} disabled={phase === "starting"}>
          {phase === "starting" ? "マイクを準備しています…" : "録音を始める"}
        </button>
      )}

      {phase === "recording" && (
        <div className="flex items-center gap-3">
          <button type="button" className="btn-danger" onClick={() => recorder.current?.stop()}>
            録音を終える
          </button>
          <p className="text-sm text-red-700">録音中　{fmtDuration(seconds)}</p>
        </div>
      )}

      {clip && phase !== "recording" && (
        <>
          <audio controls src={clip.url} className="h-10 w-full max-w-sm" />
          {phase === "transcribing" ? (
            <p className="text-sm text-stone-600">文字にしています…</p>
          ) : (
            <div>
              <label className="label" htmlFor="voice-text">
                文字起こし（相談者にも見えます。まちがいはここで直せます）
              </label>
              <textarea
                id="voice-text"
                rows={5}
                className="input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="自動で文字にできませんでした。話した内容を入力できます"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={send} disabled={phase !== "review"}>
              {phase === "sending" ? "送信中…" : phase === "review" && !text.trim() ? "音声だけ送る" : "音声と文字を送る"}
            </button>
            <button type="button" className="btn-secondary" onClick={start} disabled={phase !== "review"}>
              録り直す
            </button>
          </div>
        </>
      )}

      {error && <p className="text-sm text-red-700">{error}</p>}
      {sent && <p className="text-sm text-teal-700">送信しました。</p>}
    </div>
  );
}
