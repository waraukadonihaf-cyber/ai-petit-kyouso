"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PHOTO_MAX_SIDE } from "@/lib/photo";
import { shrinkPhoto } from "@/lib/browserFile";

export function PhotoForm({ hasPhoto }: { hasPhoto: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function request(init: RequestInit) {
    try {
      const res = await fetch("/api/photo", init);
      if (res.ok) router.refresh();
      else setError(((await res.json()) as { error?: string }).error ?? "保存できませんでした。");
    } catch {
      setError("通信できませんでした。");
    }
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    const blob = await shrinkPhoto(file, PHOTO_MAX_SIDE);
    if (blob) await request({ method: "POST", body: blob });
    else setError("この写真は開けませんでした。JPEGかPNGの写真でお試しください。");
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <label className={`btn-soft cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
          {busy ? "保存しています…" : hasPhoto ? "写真を変える" : "写真を選ぶ"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {hasPhoto && (
          <button
            type="button"
            className="text-sm text-gray-600 underline"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              await request({ method: "DELETE" });
              setBusy(false);
            }}
          >
            写真を消す
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
