// PDFの1ページ目を画像にするときに使う、日本語の文字表などを public/pdfjs に置く（npm install のあとに動く）
import { cpSync, rmSync } from "node:fs";

const from = new URL("../node_modules/pdfjs-dist/", import.meta.url);
const to = new URL("../public/pdfjs/", import.meta.url);
rmSync(to, { recursive: true, force: true });
for (const dir of ["cmaps", "standard_fonts", "wasm"]) cpSync(new URL(dir, from), new URL(dir, to), { recursive: true });
