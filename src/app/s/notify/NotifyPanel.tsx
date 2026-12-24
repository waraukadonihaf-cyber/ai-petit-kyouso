"use client";

import { useEffect, useState } from "react";
import { KINDS, TIMINGS, type NotifyPrefs } from "@/lib/notifyRules";
import { Row, RowList, RowMark } from "@/components/RowList";
import { hasDevice, removeDevice, saveDevice, savePref, sendTest, type Subscription } from "./actions";

/** addFirst：iPhoneで、まだホーム画面に追加していない。blocked：ブラウザで断っている */
type Phase = "checking" | "unsupported" | "addFirst" | "blocked" | "off" | "on";

const IPHONE_STEPS = ["画面の「共有」ボタンを押す", "「ホーム画面に追加」を選ぶ", "ホーム画面にできたアイコンから開く"];

function isApple() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

async function check(): Promise<{ phase: Phase; endpoint: string }> {
  const added = window.matchMedia("(display-mode: standalone)").matches;
  if (isApple() && !added) return { phase: "addFirst", endpoint: "" };
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) return { phase: "unsupported", endpoint: "" };
  const reg = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  if (Notification.permission === "denied") return { phase: "blocked", endpoint: "" };
  const sub = await reg.pushManager.getSubscription();
  if (sub && (await hasDevice(sub.endpoint))) return { phase: "on", endpoint: sub.endpoint };
  return { phase: "off", endpoint: "" };
}

export function NotifyPanel({ publicKey, initial }: { publicKey: string; initial: NotifyPrefs }) {
  const [phase, setPhase] = useState<Phase>("checking");
  const [endpoint, setEndpoint] = useState("");
  const [prefs, setPrefs] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let gone = false;
    check()
      .catch(() => ({ phase: "unsupported" as const, endpoint: "" }))
      .then((r) => {
        if (gone) return;
        setPhase(r.phase);
        setEndpoint(r.endpoint);
      });
    return () => {
      gone = true;
    };
  }, []);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await work();
    } catch (err) {
      console.error("[notify]", err);
      setMessage("うまくいきませんでした。もう一度お試しください。");
    }
    setBusy(false);
  }

  const turnOn = () =>
    run(async () => {
      // 許可の確認は、押した直後に出さないとiPhoneで断られる
      const permission = await Notification.requestPermission();
      if (permission === "denied") return setPhase("blocked");
      if (permission !== "granted") return;
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
      const saved = await saveDevice(sub.toJSON() as Subscription);
      if (saved.error) return setMessage(saved.error);
      setEndpoint(sub.endpoint);
      setPhase("on");
    });

  const turnOff = () =>
    run(async () => {
      await removeDevice(endpoint);
      const reg = await navigator.serviceWorker.ready;
      await (await reg.pushManager.getSubscription())?.unsubscribe();
      setPhase("off");
    });

  const change = <K extends keyof NotifyPrefs>(key: K, value: NotifyPrefs[K]) =>
    run(async () => {
      const before = prefs;
      setPrefs({ ...prefs, [key]: value });
      try {
        await savePref(key, value);
      } catch (err) {
        setPrefs(before);
        throw err;
      }
    });

  const notice = message && (
    <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm font-bold text-brand-800">
      {message}
    </p>
  );

  if (phase === "checking") return <p className="text-sm text-gray-600">確かめています…</p>;

  if (phase !== "on") {
    return (
      <>
        <div className="rounded-2xl bg-sky-glow p-6 text-white">
          <p className="phrase text-[22px] font-bold leading-snug">相談が届いたら、スマホでお知らせします。</p>
          <p className="mt-2 text-sm">この画面を閉じていても届きます。</p>
        </div>
        {phase === "addFirst" && (
          <section>
            <h2 className="mb-2 font-bold">iPhoneの方は、先にこれを</h2>
            <ol className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-xs">
              {IPHONE_STEPS.map((s, i) => (
                <li key={s} className="flex items-center gap-3 px-4 py-3.5 text-[15px] font-bold">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            <p className="mt-2 text-xs leading-relaxed text-gray-600">
              アイコンから開いたら、「メニュー」の「スマホへの通知」をもう一度開いてください。ログインを求められたら、いつものIDとパスワードで入れます。
            </p>
          </section>
        )}
        {phase === "blocked" && (
          <p className="card text-sm leading-relaxed">
            この端末では、通知が「許可しない」になっています。端末やブラウザの設定で、この画面の通知を「許可」に変えてから、もう一度開いてください。
          </p>
        )}
        {phase === "unsupported" && (
          <p className="card text-sm leading-relaxed">
            この端末では通知を受け取れません。iPhoneの方は、iOSを新しくしてください（16.4以降が必要です）。Androidの方は、Chromeで開いてください。
          </p>
        )}
        {phase === "off" && (
          <button type="button" className="btn-primary h-14 w-full text-base" disabled={busy} onClick={turnOn}>
            通知を受け取る
          </button>
        )}
        {notice}
      </>
    );
  }

  return (
    <>
      <RowList>
        <Row mark={<RowMark icon="bell" />} title="この端末で受け取る" end={<Switch label="この端末で受け取る" on disabled={busy} onChange={turnOff} />} />
      </RowList>
      <section>
        <h2 className="mb-2 font-bold">何を、いつ受け取るか</h2>
        <RowList>
          {KINDS.map((k) => (
            <Row
              key={k.key}
              title={k.label}
              end={
                <select
                  aria-label={`${k.label}を、いつ受け取るか`}
                  value={prefs[k.key]}
                  disabled={busy}
                  onChange={(e) => change(k.key, e.target.value)}
                  className="h-11 rounded-lg border border-gray-300 bg-white px-2 text-base font-bold text-brand-700 sm:text-sm"
                >
                  {TIMINGS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              }
            />
          ))}
        </RowList>
        <p className="mt-2 text-xs text-gray-600">受け取らないものも、「お知らせ」の画面には出ます。</p>
      </section>
      <RowList>
        <Row
          title="夜は鳴らさない"
          note="夜10時から朝8時まで。要注意はのぞく"
          end={<Switch label="夜は鳴らさない" on={prefs.quietNight} disabled={busy} onChange={(v) => change("quietNight", v)} />}
        />
      </RowList>
      <button
        type="button"
        className="btn-secondary w-full"
        disabled={busy}
        onClick={() => run(async () => setMessage((await sendTest(endpoint)) ? "送りました。少し待つと届きます。" : "送れませんでした。一度オフにして、もう一度オンにしてください。"))}
      >
        ためしに1通送る
      </button>
      {notice}
    </>
  );
}

function Switch({ label, on, disabled, onChange }: { label: string; on: boolean; disabled: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition ${on ? "justify-end bg-fill" : "justify-start bg-gray-300"}`}
    >
      <span className="h-6 w-6 rounded-full bg-white shadow-xs" />
    </button>
  );
}
