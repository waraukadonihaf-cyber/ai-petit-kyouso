"use client";

import { useEffect, useRef, useState } from "react";
import { newRecognition, type Recognition } from "@/lib/recognition";
import { VOICE_MAX_SEC, fmtDuration, voiceExt, voiceMime } from "@/lib/voice";
import { Icon } from "./Icons";

type Phase = "idle" | "starting" | "listening" | "writing";
const BY_KEYBOARD = "この端末では自動で文字にできません。入力欄を押して、キーボードのマイクで話すと入力できます。";

/**
 * 話した言葉を文字にして onText に渡す。音声は残さない。
 * サーバーの文字起こしがあれば録音して送り、なければブラウザの音声認識を使う。
 */
export function Dictate({
  serverTranscription,
  onText,
  onUnavailable,
  big = false,
  label = "話して足す",
  className = "btn-secondary h-13 px-4",
}: {
  serverTranscription: boolean;
  onText: (text: string) => void;
  /** 話せないと分かったとき（入力欄に移るなど） */
  onUnavailable?: () => void;
  /** 画面の主役にする、大きな丸いボタン */
  big?: boolean;
  label?: string;
  className?: string;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const stop = useRef<(() => void) | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  const alive = useRef(true);

  // 画面を離れたら、必ずマイクを止める
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      cancel.current?.();
    };
  }, []);

  function finish(text: string, message = "") {
    stop.current = null;
    cancel.current = null;
    if (!alive.current) return;
    setPhase("idle");
    setError(message);
    if (text.trim()) onText(text.trim());
  }

  function fail(name: string) {
    if (name === "NotAllowedError" || name === "not-allowed") return finish("", "マイクが許可されていません。ブラウザの設定でマイクを許可してください。");
    finish("", BY_KEYBOARD);
    onUnavailable?.();
  }

  /** 秒を数え、3分で止める。止める関数を返す */
  function clock(onLimit: () => void) {
    const startedAt = Date.now();
    const id = setInterval(() => {
      const sec = Math.floor((Date.now() - startedAt) / 1000);
      setSeconds(sec);
      if (sec >= VOICE_MAX_SEC) onLimit();
    }, 250);
    return () => clearInterval(id);
  }

  function listen() {
    const first = newRecognition();
    if (!first) return fail("unsupported");
    let on = true;
    let failed = "";
    const heard: string[] = [];
    let current: Recognition = first;
    const stopClock = clock(() => stop.current?.());

    // 続けて聞く設定にすると同じ言葉が重なる端末があるので、ひと区切りごとに聞き直す
    const run = (r: Recognition) => {
      current = r;
      let part = "";
      r.lang = "ja-JP";
      r.continuous = false;
      r.onresult = (e) => {
        part = Array.from(e.results, (x) => x[0].transcript).join("");
      };
      r.onerror = (e) => {
        if (e.error !== "no-speech" && e.error !== "aborted") {
          failed = e.error;
          on = false;
        }
      };
      r.onend = () => {
        if (part) heard.push(part);
        const next = on ? newRecognition() : null;
        if (next) return run(next);
        stopClock();
        if (failed && heard.length === 0) return fail(failed);
        finish(heard.join(""), heard.length ? "" : "声が聞きとれませんでした。もう一度お試しください。");
      };
      try {
        r.start();
      } catch {
        on = false;
        stopClock();
        fail("start");
      }
    };
    stop.current = () => {
      on = false;
      setPhase("writing");
      current.stop();
    };
    cancel.current = () => {
      on = false;
      stopClock();
      current.abort();
    };
    setPhase("listening");
    run(first);
  }

  async function record() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return fail("unsupported");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      return fail(err instanceof DOMException ? err.name : "");
    }
    const release = () => stream.getTracks().forEach((t) => t.stop());
    if (!alive.current) return release();
    const mimeType = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48_000 });
    const chunks: Blob[] = [];
    const startedAt = Date.now();
    const stopClock = clock(() => stop.current?.());
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onstop = async () => {
      release();
      stopClock();
      if (!alive.current) return;
      setPhase("writing");
      const type = voiceMime(rec.mimeType || chunks[0]?.type || "") ?? "audio/webm";
      const fd = new FormData();
      fd.append("audio", new Blob(chunks, { type }), `voice.${voiceExt(type)}`);
      fd.append("durationSec", String(Math.round((Date.now() - startedAt) / 1000)));
      try {
        const res = await fetch("/api/voice/transcribe", { method: "POST", body: fd });
        const json = (await res.json()) as { text?: string; error?: string };
        finish(json.text ?? "", res.ok ? (json.text?.trim() ? "" : "声が聞きとれませんでした。もう一度お試しください。") : (json.error ?? "文字にできませんでした。"));
      } catch {
        finish("", "通信できませんでした。もう一度お試しください。");
      }
    };
    stop.current = () => rec.state === "recording" && rec.stop();
    cancel.current = () => {
      stopClock();
      release();
    };
    rec.start();
    setPhase("listening");
  }

  function toggle() {
    if (phase === "listening") return stop.current?.();
    setError("");
    setSeconds(0);
    setPhase("starting");
    if (serverTranscription) void record();
    else listen();
  }

  const busy = phase === "starting" || phase === "writing";
  const listening = phase === "listening";
  const text = { idle: label, starting: "準備しています", listening: `話し終えたら押す ${fmtDuration(seconds)}`, writing: "文字にしています" }[phase];

  if (big) {
    return (
      <div className="flex flex-col items-center text-center">
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-label={text}
          className={`flex h-28 w-28 items-center justify-center rounded-full text-white shadow-lg disabled:opacity-60 ${listening ? "bg-red-600 motion-safe:animate-pulse" : "bg-sky-glow"}`}
        >
          {listening ? <span aria-hidden className="h-9 w-9 rounded-lg bg-white" /> : <Icon name="mic" className="h-11 w-11" />}
        </button>
        <p className="mt-4 text-lg font-bold" aria-live="polite">
          {text}
        </p>
        {error && <p className="phrase mt-2 max-w-sm text-sm leading-relaxed text-red-700">{error}</p>}
      </div>
    );
  }
  return (
    <>
      <button type="button" onClick={toggle} disabled={busy} className={`${className} ${listening ? "border-red-600! text-red-700!" : ""}`}>
        <Icon name="mic" />
        {text}
      </button>
      {error && <p className="phrase order-last w-full text-xs leading-relaxed text-red-700">{error}</p>}
    </>
  );
}
