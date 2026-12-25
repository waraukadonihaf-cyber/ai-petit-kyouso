const PATHS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  chat: "M4 5h16v11H11l-5 4v-4H4z",
  book: "M5 4h14v16H5zM9 4v16",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  people: "M12.5 8a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3.5 3.5 0 010 6.5M17.5 14.5c2.5.8 3.5 3 3.5 5.500",
  person: "M15.5 8a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0zM5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5",
  menu: "M4 7h16M4 12h16M4 17h16",
  mic: "M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  up: "M12 19V5M6 11l6-6 6 6",
  bell: "M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4",
  link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1",
  shield: "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z",
  search: "M17 11a6 6 0 11-12 0 6 6 0 0112 0zM15.500 15.500L20 20",
  check: "M5 12.500l4.500 4.500L19 7.500",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM15 12a3 3 0 11-6 0 3 3 0 016 0z",
  play: "M7 4.500v15l12-7.500z",
  plus: "M12 5v14M5 12h14",
  file: "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
