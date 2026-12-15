import { cookies } from "next/headers";
import { readSessionValue } from "./auth";

/**
 * テスト環境だけで使う「アカウント切り替え」。
 * 環境変数 DEV_ACCOUNT_SWITCH=1 のときだけ有効（本番の render.yaml には入れない）。
 */
export function devSwitchEnabled(): boolean {
  return process.env.DEV_ACCOUNT_SWITCH === "1";
}

export const DEV_UNLOCK_COOKIE = "pk_dev_unlock";

/** 合言葉を入れたブラウザかどうか */
export async function isUnlocked(): Promise<boolean> {
  const jar = await cookies();
  return readSessionValue(jar.get(DEV_UNLOCK_COOKIE)?.value) === "dev-unlock";
}
