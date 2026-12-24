// ブラウザの中で、選んだファイルをサーバーへ送れる形にする（"use client" の画面から使う）
import { FILE_MAX_BYTES, PDF } from "./ideas";

const toJpeg = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));

/** 端末の写真を小さなJPEGにする。作り直すので、撮影場所などの情報も消える */
export async function shrinkPhoto(file: File, maxSide: number): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const g = canvas.getContext("2d");
    if (!g) return null;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await toJpeg(canvas, 0.82);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** PDFの1ページ目を画像にし、ページ数を数える。読めないPDFなら null（そのまま送る） */
async function readPdf(file: File): Promise<{ pages: number; cover: Blob | null } | null> {
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
    const task = pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      cMapUrl: "/pdfjs/cmaps/",
      standardFontDataUrl: "/pdfjs/standard_fonts/",
      wasmUrl: "/pdfjs/wasm/",
    });
    try {
      const pdf = await task.promise;
      const page = await pdf.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 800 / Math.max(base.width, base.height) });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      return { pages: pdf.numPages, cover: await toJpeg(canvas, 0.8) };
    } finally {
      await task.destroy();
    }
  } catch (err) {
    console.error("[pdf] 1ページ目を画像にできませんでした", err);
    return null;
  }
}

/** PDFか写真を、送れる形にする。写真は文字が読める大きさのJPEGにする */
export async function uploadForm(file: File): Promise<{ fd: FormData } | { error: string }> {
  const fd = new FormData();
  if (file.type === PDF || /\.pdf$/i.test(file.name)) {
    if (file.size > FILE_MAX_BYTES) return { error: "ファイルが大きすぎます。10MBまでのものをえらんでください。" };
    fd.append("file", file, file.name);
    const pdf = await readPdf(file);
    if (pdf) {
      fd.append("pages", String(pdf.pages));
      if (pdf.cover) fd.append("cover", pdf.cover, "cover.jpg");
    }
    return { fd };
  }
  const photo = file.type.startsWith("image/") ? await shrinkPhoto(file, 2400) : null;
  if (!photo) return { error: "このファイルは使えませんでした。PDFか写真（JPEG・PNG）をえらんでください。" };
  fd.append("file", photo, file.name.replace(/\.[^.]+$/, "") + ".jpg");
  return { fd };
}
