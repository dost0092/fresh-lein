// Small two-tone icons share the ink, paper and gold of the hero.
const blue = "#4168c8";
const sky = "#cadbff";
const gold = "#ffcb32";
const paper = "#fff7e6";

const marks = {
  research: <>
    <rect x="7" y="7" width="32" height="39" rx="3" fill={blue} />
    <rect x="12" y="11" width="32" height="39" rx="3" fill={paper} />
    <circle cx="23" cy="22" r="4" fill={sky} />
    <path d="M16 32c2-7 12-7 14 0z" fill={blue} />
    <path d="M17 38h12m-12 5h9" />
    <path d="m46 42 9 10-4 4-10-10" fill={gold} />
    <circle cx="40" cy="36" r="11" fill={sky} />
    <path d="M34 36a6 6 0 0 1 6-6" stroke="white" strokeWidth="3" />
  </>,
  mail: <>
    <path d="M5 24 26 8l21 16v25H5z" fill={blue} />
    <path d="M11 33V13h30v21L26 43z" fill={paper} />
    <path d="M17 20h16m-16 6h12" />
    <path d="M5 24v25h42V24L26 38z" fill={sky} />
    <path d="m5 49 17-14m25 14L30 35" />
    <circle cx="46" cy="42" r="12" fill={gold} />
    <path d="M46 35v7l5 3" />
  </>,
  replies: <>
    <path d="M22 23h29a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5h-2v8l-11-8H22a5 5 0 0 1-5-5V28a5 5 0 0 1 5-5" fill={blue} />
    <path d="M11 8h27a6 6 0 0 1 6 6v17a6 6 0 0 1-6 6H24L13 46v-9h-2a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Z" fill={paper} />
    <path d="M13 18h22m-22 8h13" />
    <circle cx="46" cy="37" r="12" fill={gold} />
    <path d="m40 37 4 4 8-8" strokeWidth="2.5" />
  </>,
  fundraising: <>
    <rect x="7" y="35" width="10" height="17" fill={paper} />
    <rect x="24" y="25" width="10" height="27" fill={sky} />
    <rect x="41" y="13" width="10" height="39" fill={blue} />
    <path d="M5 52h51M8 24l8-10 6 2 10-11m-9 0h9v9" stroke={gold} strokeWidth="3" />
    <circle cx="45" cy="42" r="12" fill={gold} />
    <path d="M48 36h-5a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6h-6m4-14v16" />
  </>,
  "real-estate": <>
    <path d="M8 27 27 9l19 18v26H8Z" fill={paper} />
    <path d="M3 27 27 5l24 22-5 4-19-17L8 31Z" fill={sky} />
    <path d="M16 53V34h10v19" fill={blue} />
    <path d="M45 55s13-13 13-23a13 13 0 1 0-26 0c0 10 13 23 13 23Z" fill={gold} />
    <circle cx="45" cy="32" r="5" fill={paper} />
  </>,
  sales: <>
    <circle cx="27" cy="33" r="23" fill={sky} />
    <circle cx="27" cy="33" r="16" fill={paper} />
    <circle cx="27" cy="33" r="8" fill={blue} />
    <path d="M28 32 48 12" strokeWidth="3" />
    <path d="m42 18-1-7 10-9 1 7 7 1-10 9Z" fill={gold} />
  </>,
  agencies: <>
    <path d="M20 19V9h20v10" stroke={sky} strokeWidth="5" />
    <rect x="5" y="16" width="50" height="36" rx="5" fill={blue} />
    <path d="M5 31V20q0-4 4-4h42q4 0 4 4v11l-25 6Z" fill={sky} />
    <rect x="25" y="30" width="10" height="12" rx="2" fill={gold} />
  </>,
};

export function OutreachIcon({ name }: { name: string }) {
  return (
    <svg width="52" height="52" viewBox="0 0 62 62" fill="none" stroke="#112448"
      strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {marks[name as keyof typeof marks] ?? marks.agencies}
    </svg>
  );
}
