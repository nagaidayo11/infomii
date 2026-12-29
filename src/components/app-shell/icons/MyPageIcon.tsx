import type { CSSProperties, ReactNode } from "react";

const drawings = {
  profile: <><rect fill="var(--icon-fill)" x="3" y="4" width="22" height="20" rx="4" /><circle cx="10" cy="11" r="2.5" fill="var(--icon-accent)" /><path d="M6.5 19a3.5 3.5 0 0 1 7 0m3-8h5m-5 5h5" /></>,
  account: <><rect fill="var(--icon-fill)" x="4" y="12" width="20" height="12" rx="4" /><path d="M9 12V8a5 5 0 0 1 10 0v4m-5 5v3" /><circle cx="14" cy="17" r="1" fill="currentColor" /></>,
  billing: <><rect fill="var(--icon-fill)" x="3" y="5" width="22" height="18" rx="4" /><path d="M3 11h22m-17 7h5" /><path d="m19 15 2 2-2 2-2-2Z" fill="var(--icon-accent)" /></>,
  notifications: <><path fill="var(--icon-fill)" d="M5 20c2-2 2.5-3.5 2.5-7a6.5 6.5 0 1 1 13 0c0 3.5.5 5 2.5 7Zm6.5 3a2.5 2.5 0 0 0 5 0M14 4V2" /><circle cx="22.5" cy="7" r="2" fill="var(--icon-accent)" /></>,
  language: <><circle fill="var(--icon-fill)" cx="14" cy="14" r="11" /><ellipse cx="14" cy="14" rx="5" ry="11" /><path d="M4 10h20M4 18h20" /></>,
  contact: <><path fill="var(--icon-fill)" d="M7 4h14a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H12l-6 4v-4a4 4 0 0 1-3-4V8a4 4 0 0 1 4-4Z" /><path d="M8 10h12M8 15h8" /></>,
  legal: <><path fill="var(--icon-fill)" d="M5 5h6c1.5 0 3 1 3 2.5C14 6 15.5 5 17 5h6v17h-6c-1.5 0-3 1-3 2.5C14 23 12.5 22 11 22H5Zm9 2.5v17" /><path d="M8 10h3m-3 5h3m6-5h3m-3 5h3" /></>,
  store: <><path d="M5 10h18l2 14H3Z" fill="var(--icon-fill)" /><path d="M10 10V7a4 4 0 0 1 8 0v3m-6 7 2 2 3-4" /></>,
  delete: <><path d="M6 7l1.4 15a2 2 0 0 0 2 2h9.2a2 2 0 0 0 2-2L22 7Z" fill="var(--icon-fill)" /><path d="M3 7h22M10 7V4h8v3m-6 5v7m4-7v7" /></>,
} satisfies Record<string, ReactNode>;

export type MyPageIconName = keyof typeof drawings;

const colors = {
  profile: ["#157468", "#bcece0", "#f8cc76"],
  account: ["#385d9b", "#ccddff", "#89b0f6"],
  billing: ["#8b5420", "#ffe3ad", "#f4af51"],
  notifications: ["#8a591a", "#ffdc82", "#f08074"],
  language: ["#286a9a", "#c0e9ff", "#81d0f1"],
  contact: ["#7750a0", "#e9d8ff", "#bf9af0"],
  legal: ["#166c62", "#c4eee2", "#79cfb6"],
  store: ["#455aad", "#d6deff", "#9eaef9"],
  delete: ["#a23955", "#ffc9d6", "#ed7e9c"],
} satisfies Record<MyPageIconName, [string, string, string]>;

export function MyPageIcon({ name }: { name: MyPageIconName }) {
  const [outline, fill, accent] = colors[name];
  return (
    <svg aria-hidden="true" width="27" height="27" viewBox="0 0 28 28" fill="none"
      style={{ "--icon-fill": fill, "--icon-accent": accent } as CSSProperties}
      color={outline} stroke={outline} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      {drawings[name]}
    </svg>
  );
}
