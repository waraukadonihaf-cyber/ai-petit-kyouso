/** サーバーが動きはじめたときに1度だけ呼ばれる。朝8時のまとめの通知を、1分ごとに確かめる */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { sendMorningDigests } = await import("@/lib/push");
  let running = false;
  setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await sendMorningDigests();
    } catch (err) {
      console.error("[push] 朝のまとめを送れませんでした", err);
    } finally {
      running = false;
    }
  }, 60_000).unref();
}
