"use client";

import { useState, useTransition } from "react";
import { styleSample } from "@/lib/beliefText";
import { BottomBar } from "@/components/BottomBar";
import { Icon } from "@/components/Icons";
import { saveStyle } from "../actions";

const CALLS = ["〇〇さん", "〇〇ちゃん"];
type Style = { howToCall: string; wordsUse: string[]; wordsAvoid: string[]; sessionInviteText: string };

/** 例文を見ながら、分身の話し方を決める */
export function StyleForm(initial: Style) {
  const [v, setV] = useState<Style>(initial);
  const [own, setOwn] = useState(!CALLS.includes(initial.howToCall));
  const [pending, start] = useTransition();

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-brand-50 p-4" aria-live="polite">
        <p className="text-xs font-bold text-brand-800">分身は、こんなふうに話します</p>
        <p className="mt-1.5 break-words text-[15px] leading-relaxed">{styleSample(v.howToCall || "〇〇さん", v.wordsUse)}</p>
      </section>
      <section>
        <h2 className="mb-2 font-bold">呼び方</h2>
        <div className="grid grid-cols-3 gap-2 text-sm font-bold">
          {[...CALLS.map((c) => ({ label: c.replace("〇〇", "さくら"), on: !own && v.howToCall === c, pick: () => (setOwn(false), setV({ ...v, howToCall: c })) })), { label: "自分で決める", on: own, pick: () => setOwn(true) }].map((c) => (
            <button key={c.label} type="button" aria-pressed={c.on} onClick={c.pick} className={`rounded-xl py-3 ${c.on ? "border-2 border-fill bg-brand-50" : "border border-gray-300"}`}>
              {c.label}
            </button>
          ))}
        </div>
        {own && (
          <div className="mt-3">
            <label className="label" htmlFor="howToCall">
              〇〇のところに、相談者の名前が入ります
            </label>
            <input id="howToCall" maxLength={50} value={v.howToCall} onChange={(e) => setV({ ...v, howToCall: e.target.value })} className="input" />
          </div>
        )}
      </section>
      <Words title="よく使う言葉" words={v.wordsUse} onChange={(wordsUse) => setV({ ...v, wordsUse })} placeholder="例：話してくれてありがとう" />
      <Words title="使わない言葉" gray words={v.wordsAvoid} onChange={(wordsAvoid) => setV({ ...v, wordsAvoid })} placeholder="例：我慢しましょう" />
      <section>
        <label htmlFor="invite" className="mb-2 block font-bold">
          個別セッションに誘うとき
        </label>
        <textarea id="invite" rows={4} maxLength={1000} value={v.sessionInviteText} onChange={(e) => setV({ ...v, sessionInviteText: e.target.value })} className="input leading-relaxed" />
      </section>
      <BottomBar>
        <button type="button" className="btn-primary h-13 w-full text-base" disabled={pending} onClick={() => start(() => saveStyle(v))}>
          {pending ? "保存しています…" : "保存する"}
        </button>
      </BottomBar>
    </div>
  );
}

function Words({ title, words, onChange, placeholder, gray = false }: { title: string; words: string[]; onChange: (w: string[]) => void; placeholder: string; gray?: boolean }) {
  const [text, setText] = useState("");
  function add() {
    const w = text.replace(/[「」]/g, "").trim();
    if (w && !words.includes(w)) onChange([...words, w]);
    setText("");
  }
  return (
    <section>
      <h2 className="mb-2 font-bold">{title}</h2>
      <div className="flex flex-wrap gap-2 text-sm font-bold">
        {words.map((w) => (
          <span key={w} className={`inline-flex max-w-full items-center rounded-full pl-4 ${gray ? "bg-gray-100 text-gray-800" : "bg-brand-100 text-brand-800"}`}>
            <span className="min-w-0 break-words py-2">{w}</span>
            <button type="button" aria-label={`「${w}」を外す`} onClick={() => onChange(words.filter((x) => x !== w))} className="flex h-10 w-10 shrink-0 items-center justify-center text-lg">
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          value={text}
          maxLength={60}
          onChange={(e) => setText(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              add();
            }
          }}
          aria-label={`${title}を足す`}
          placeholder={placeholder}
          className="input min-w-0 flex-1"
        />
        <button type="button" onClick={add} className="btn-secondary px-4">
          <Icon name="plus" className="h-4 w-4" />
          足す
        </button>
      </div>
    </section>
  );
}
