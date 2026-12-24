import { FILE_MAX_BYTES, PDF, isPdf } from "./ideas";
import { isJpeg } from "./photo";

export class UploadError extends Error {}

const COVER_MAX_BYTES = 1024 * 1024;

export type UploadedFile = { name: string; mimeType: string; pages: number; data: Uint8Array<ArrayBuffer>; cover: Uint8Array<ArrayBuffer> | null };

/** PDFか写真（画面側でJPEGにしたもの）を1つ読む。形式は、名前ではなく中身で確かめる */
export async function readUpload(req: Request): Promise<{ fd: FormData; file: UploadedFile }> {
  // 本体を読み込む前に大きさで断る（サーバーのメモリを守る）
  const length = Number(req.headers.get("content-length") ?? NaN);
  if (!(length <= FILE_MAX_BYTES + COVER_MAX_BYTES + 64 * 1024)) throw new UploadError("ファイルが大きすぎます。10MBまでのものをえらんでください。");
  const fd = await req.formData();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) throw new UploadError("ファイルを読めませんでした。もう一度えらんでください。");
  if (file.size > FILE_MAX_BYTES) throw new UploadError("ファイルが大きすぎます。10MBまでのものをえらんでください。");
  const data = new Uint8Array(await file.arrayBuffer());
  const mimeType = isJpeg(data) ? "image/jpeg" : isPdf(data) ? PDF : null;
  if (!mimeType) throw new UploadError("PDFか写真をえらんでください。");

  let cover: UploadedFile["cover"] = null;
  const c = fd.get("cover");
  if (mimeType === PDF && c instanceof File && c.size > 0 && c.size <= COVER_MAX_BYTES) {
    const bytes = new Uint8Array(await c.arrayBuffer());
    if (isJpeg(bytes)) cover = bytes;
  }
  const pages = Number(fd.get("pages"));
  return {
    fd,
    file: {
      name: file.name.replace(/[\u0000-\u001f\\/]/g, " ").trim().slice(0, 100) || "資料",
      mimeType,
      pages: mimeType === PDF && Number.isInteger(pages) && pages > 0 && pages < 10000 ? pages : 0,
      data,
      cover,
    },
  };
}
