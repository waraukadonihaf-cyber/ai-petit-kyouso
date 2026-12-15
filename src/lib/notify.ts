/**
 * 危険時の運営への通知。OPERATOR_NOTIFY_WEBHOOK_URL（Slack互換）があれば送る。
 * 無ければサーバーログに出すだけ（運営画面の「通知」には必ず残る）。相談本文は含めない。
 */
export async function notifyOperators(text: string) {
  const url = process.env.OPERATOR_NOTIFY_WEBHOOK_URL;
  if (!url) {
    console.warn("[notify]", text);
    return;
  }
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch (err) {
    console.error("[notify] 通知の送信に失敗しました", err);
  }
}
