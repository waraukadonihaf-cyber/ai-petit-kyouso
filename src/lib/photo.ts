// 先生の写真。画面側で小さなJPEGにしてから送るので、サーバーでは大きさと形式だけ確かめる。
export const PHOTO_MAX_BYTES = 1024 * 1024;
export const PHOTO_MAX_SIDE = 1000;

/** 更新したら古い写真が残らないよう、更新日時をURLに入れる */
export function photoSrc(salonId: string, updatedAt: Date): string {
  return `/api/photo/${salonId}?v=${updatedAt.getTime()}`;
}

export function isJpeg(data: Uint8Array): boolean {
  return data.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
}
