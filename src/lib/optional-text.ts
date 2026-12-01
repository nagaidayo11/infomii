/**
 * Normalize optional secondary text for canvas/preview.
 * Empty strings and leftover settings-hint copy stay hidden (edit via settings).
 */
export function optionalText(value: string | undefined | null): string {
  const raw = (value ?? "").trim();
  if (raw === "空欄にすると非表示" || raw === "空欄にすると表示しません") return "";
  return raw;
}
