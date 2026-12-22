/** Format client-side timestamps in the selected site language. */
export function formatRelativeTime(value: string | number, showSeconds = false): string {
  const lang = typeof document === "undefined" ? undefined : document.documentElement.lang || undefined;
  const date = new Date(value);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (!Number.isFinite(seconds)) return "";
  const relative = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  if (seconds < 60) return relative.format(showSeconds && seconds >= 10 ? -seconds : 0, "second");
  if (seconds < 3600) return relative.format(-Math.floor(seconds / 60), "minute");
  if (seconds < 86400) return relative.format(-Math.floor(seconds / 3600), "hour");
  if (seconds < 604800) return relative.format(-Math.floor(seconds / 86400), "day");
  return date.toLocaleDateString(lang, { month: "short", day: "numeric" });
}
