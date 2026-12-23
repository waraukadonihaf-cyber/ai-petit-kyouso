"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PHOTO_MAX_SIDE } from "@/lib/photo";

/** 端末の写真を小さなJPEGにする。作り直すので、撮影場所などの情報も消える */
async function shrink(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const g = canvas.getContext("2d");
    if (!g) return null;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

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
    const blob = await shrink(file);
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
