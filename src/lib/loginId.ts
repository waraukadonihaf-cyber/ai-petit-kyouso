// ログインIDとパスワードの決まり。入力画面（ブラウザ）とサーバーの両方で使う

export const PASSWORD_MIN = 8;

/** ログインIDは半角英数字と . _ - の3〜30文字。大文字・全角は小文字・半角にそろえる */
export function normalizeLoginId(raw: string): string | null {
  const id = raw.normalize("NFKC").trim().toLowerCase();
  return /^[a-z0-9._-]{3,30}$/.test(id) ? id : null;
}

/** 新しいパスワードのチェック。問題があればメッセージを返す */
export function passwordProblem(pw: string): string | null {
  if (pw.length < PASSWORD_MIN) return `パスワードは${PASSWORD_MIN}文字以上にしてください。`;
  if (pw.length > 200) return "パスワードが長すぎます。";
  return null;
}

export const LOGIN_ID_PROBLEM = "ログインIDは、半角の英語と数字（と . _ -）で、3〜30文字にしてください。";
export const LOGIN_ID_TAKEN = "このログインIDは、ほかの人が使っています。別のIDにしてください。";
