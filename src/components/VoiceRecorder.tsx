"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { IdeaCard } from "@/lib/ideaData";
import { AttachIdea } from "./AttachIdea";
import { Icon } from "./Icons";
import { newRecognition, type Recognition } from "@/lib/recognition";
import { VOICE_MAX_SEC, fmtDuration, voiceExt, voiceMime } from "@/lib/voice";

const BARS = [30, 55, 80, 45, 95, 60, 35, 70, 100, 65, 40, 85, 55, 90, 45, 30, 75, 50, 95, 60, 35, 70, 40];

type Phase = "idle" | "starting" | "recording" | "transcribing" | "review" | "sending";

/**
 * 録音しながら文字にできるのは、PCのChrome系だけ。
 * スマホで同時に使うと、録音のほうが止まったり無音になったりするので使わない。
 */
function recognitionWhileRecording(): Recognition | null {
  const ua = navigator.userAgent;
  return /Android|Mobile/.test(ua) || !/Chrome\//.test(ua) ? null : newRecognition();
}

export function VoiceRecorder({
  clientId,
  holdItemId,
  openedAt,
  hints = [],
  ideas,
  ideaId,
  onIdea,
  serverTranscription,
}: {
  clientId: string;
  holdItemId?: string;
  openedAt?: number;
  /** 録音中に見せる、話すヒント */
  hints?: string[];
  /** 声に添えられる考え方と、いまえらんでいるもの */
  ideas: IdeaCard[];
  ideaId: string;
  onIdea: (id: string) => void;
  serverTranscription: boolean;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [choosing, setChoosing] = useState(false);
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

      const sr = serverTranscription ? null : recognitionWhileRecording();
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
    if (ideaId) fd.append("ideaId", ideaId);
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
      onIdea("");
      setPhase("idle");
      setSent(true);
    }
    router.refresh();
  }

  return (
    <div className="space-y-4 rounded-2xl border border-brand-100 bg-gradient-to-b from-white to-brand-100 p-5">
      <p className="text-xl font-bold">いつもの声で、大丈夫です。</p>

      {(phase === "idle" || phase === "starting") && (
        <div className="space-y-2">
          <button type="button" className="btn-primary h-14 w-full text-base" onClick={start} disabled={phase === "starting"}>
            <Icon name="mic" />
            {phase === "starting" ? "マイクを準備しています…" : "録音を始める"}
          </button>
          <p className="text-xs text-gray-600">3分まで。送る前に聞き直して、文字も直せます。</p>
        </div>
      )}

      {phase === "recording" && (
        <div className="space-y-3 text-center">
          <div aria-hidden className="flex h-24 items-center justify-center gap-1">
            {BARS.map((h, i) => (
              <span
                key={i}
                className="w-1.5 rounded-full bg-brand-600 motion-safe:animate-voice-bar"
                style={{ height: `${h}%`, animationDelay: `${(i % 7) * -0.17}s` }}
              />
            ))}
          </div>
          <p className="text-5xl font-bold tabular-nums">{fmtDuration(seconds)}</p>
          <p className="text-xs text-gray-600">録音中・3分まで</p>
          <button type="button" className="btn-primary h-14 w-full text-base" onClick={() => recorder.current?.stop()}>
            <span aria-hidden className="h-4 w-4 rounded bg-on-fill" />
            録音を終える
          </button>
        </div>
      )}

      {hints.length > 0 && !clip && (
        <div className="rounded-xl border border-brand-100 bg-white p-4">
          <p className="mb-1 text-xs font-bold text-brand-700">話すヒント（分身の下書きから）</p>
          <ul className="list-inside list-disc text-sm leading-relaxed">
            {hints.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </div>
      )}

      {clip && phase !== "recording" && (
        <>
          <audio controls src={clip.url} className="h-10 w-full max-w-sm" />
          {phase === "transcribing" ? (
            <p className="text-sm text-gray-600">文字にしています…</p>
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
          {phase !== "transcribing" && <AttachIdea ideas={ideas} text={text} value={ideaId} onChange={onIdea} open={choosing} onOpen={setChoosing} />}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={send} disabled={phase !== "review"}>
              {phase === "sending" ? "送信中…" : phase === "review" && !text.trim() ? "音声だけ送る" : "音声と文字を送る"}
            </button>
            <button type="button" className="btn-secondary" onClick={start} disabled={phase !== "review"}>
              録り直す
            </button>
            {ideas.length > 0 && (
              <button type="button" className="btn-soft" onClick={() => setChoosing(true)} disabled={phase !== "review"}>
                <Icon name="book" />
                考え方を添える
              </button>
            )}
          </div>
        </>
      )}

      {error && <p className="text-sm text-red-700">{error}</p>}
      {sent && <p className="text-sm text-brand-700">送信しました。</p>}
    </div>
  );
}
