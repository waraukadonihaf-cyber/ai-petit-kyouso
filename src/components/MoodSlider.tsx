"use client";

import { useState } from "react";
import { MOODS } from "@/lib/platform";

/** いまの気持ちを、指ですべらせて選ぶ。さわるまでは「未選択」のまま送られる */
export function MoodSlider({ initial }: { initial?: number | null }) {
  const [mood, setMood] = useState<number | null>(initial ?? null);
  const label = MOODS.find((m) => m.value === mood)?.label;
  return (
    <div>
      <div className="flex items-center justify-between text-[15px] font-medium">
        <label htmlFor="mood-slider">いまの気持ち</label>
        <span aria-hidden className={label ? "" : "text-xs font-normal text-gray-500"}>
          {label ?? "すべらせて選ぶ"}
        </span>
      </div>
      <input type="hidden" name="mood" value={mood ?? ""} />
      <input
        id="mood-slider"
        type="range"
        min={1}
        max={5}
        step={1}
        value={mood ?? 3}
        aria-valuetext={label ?? "まだ選んでいません"}
        onChange={(e) => setMood(Number(e.target.value))}
        onClick={(e) => setMood(Number(e.currentTarget.value))}
        className={`mood-range mt-3 ${mood ? "" : "opacity-60"}`}
      />
      <div className="mt-1.5 flex justify-between text-xs text-gray-600">
        <span>{MOODS[0].label}</span>
        <span>{MOODS[MOODS.length - 1].label}</span>
      </div>
    </div>
  );
}
