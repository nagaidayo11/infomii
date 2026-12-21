/** Format client-side timestamps in the browser's language. */
export function formatRelativeTime(value: string | number, showSeconds = false): string {
  const date = new Date(value);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (!Number.isFinite(seconds)) return "";
  const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  if (seconds < 60) return relative.format(showSeconds && seconds >= 10 ? -seconds : 0, "second");
  if (seconds < 3600) return relative.format(-Math.floor(seconds / 60), "minute");
  if (seconds < 86400) return relative.format(-Math.floor(seconds / 3600), "hour");
  if (seconds < 604800) return relative.format(-Math.floor(seconds / 86400), "day");
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
