/** トップページの絵：夜、スマホの光を見ている人の横顔 */
export function NightScene({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 380 390 464" preserveAspectRatio="xMidYMax slice" className={className}>
      <defs>
        <radialGradient id="night-glow">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity=".95" />
          <stop offset=".35" stopColor="#ff9d5c" stopOpacity=".42" />
          <stop offset="1" stopColor="#ff7a45" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="night-rim">
          <stop offset="0" stopColor="#ffc48a" />
          <stop offset=".35" stopColor="#7a4334" />
          <stop offset="1" stopColor="#14152a" />
        </linearGradient>
      </defs>
      <circle cx="150" cy="630" r="250" fill="url(#night-glow)" />
      <path
        fill="#0b0c18"
        d="M390 470c-20-34-58-48-94-42-52 8-78 50-76 98 1 14 0 22-5 32l-13 24c-3 6 0 9 8 11l3 1-2 11 5 5-3 9 4 7c-2 16 4 26 20 27l24-2c6 20 2 44-14 62-30 22-52 60-54 131h197z"
      />
      <path
        fill="none"
        stroke="url(#night-rim)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M296 428c-52 8-78 50-76 98 1 14 0 22-5 32l-13 24c-3 6 0 9 8 11l3 1-2 11 5 5-3 9 4 7c-2 16 4 26 20 27l24-2"
      />
      <path fill="#05060d" d="M296 426c-46 4-74 36-78 78 22 6 44-8 54-30 2 60 6 110-6 150-6 40-2 90 24 130h100V470c-20-34-58-48-94-44z" />
      <path fill="none" stroke="#a65f43" strokeWidth="2.5" strokeLinecap="round" d="M296 426c-46 4-74 36-78 78 22 6 44-8 54-30 2 60 6 110-6 150" />
      <rect x="112" y="606" width="46" height="88" rx="8" transform="rotate(-18 135 650)" fill="#fff3df" />
      <path fill="#0b0c18" stroke="#c0764f" strokeWidth="2" d="M390 770c-80-24-160-26-212-50l-30-34 10-10 42 22c60 14 130 16 190 34z" />
    </svg>
  );
}
