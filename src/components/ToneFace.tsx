import { TONE, type Tone } from "@/lib/clientBoard";

const SIZE = { sm: "h-10 w-10", md: "h-12 w-12 text-lg", lg: "h-14 w-14 text-xl" };

/** 名前の1文字目を出す丸。まわりの色で、いまの状態がわかる */
export function ToneFace({ name, tone, size = "md" }: { name: string; tone: Tone; size?: keyof typeof SIZE }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full font-bold ring-2 ring-offset-2 ${SIZE[size]} ${TONE[tone].face}`}>
      {[...name][0]}
    </span>
  );
}
