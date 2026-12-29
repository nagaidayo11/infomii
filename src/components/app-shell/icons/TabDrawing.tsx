import type { AppTabId } from "../app-tab-config";

export function TabDrawing({ tab }: { tab: AppTabId }) {
  return (
    <svg width="26" height="24" viewBox="0 0 28 26" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden>
      {tab === "home" && <>
        <path fill="#ffdeba" d="M4 11 14 3l10 8v10q0 2-2 2H6q-2 0-2-2Z"/>
        <path d="M2 12 14 2l12 10M10 14v1m8-1v1m-6 3q2 2 4 0"/>
      </>}
      {tab === "templates" && <>
        <rect x="3" y="3" width="9" height="9" rx="2" fill="#cdeaff"/>
        <rect x="16" y="3" width="9" height="9" rx="2" fill="#ffdeba"/>
        <rect x="3" y="15" width="9" height="9" rx="2" fill="#bcebdc"/>
        <rect x="16" y="15" width="9" height="9" rx="2" fill="#e1d6ff"/>
      </>}
      {tab === "works" && <>
        <path d="M3 8V6a2 2 0 0 1 2-2h6l3 3h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" fill="#e1d6ff"/>
        <path d="M8 12h12M8 17h9"/>
      </>}
      {tab === "settings" && <>
        <circle cx="14" cy="9" r="6" fill="#ffd6dd"/>
        <path d="M4 23q0-7 10-7t10 7Z" fill="#bcebdc"/>
        <path d="M12 9h.1m4 0h.1"/>
      </>}
    </svg>
  );
}
