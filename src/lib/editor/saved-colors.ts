const STORAGE_KEY = "infomii.editor.savedColors";
const MAX_SAVED = 5;

const listeners = new Set<(colors: string[]) => void>();

function writeSavedColors(colors: string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(colors));
  } catch {
    /* Private mode or a full disk should not block the color itself. */
  }
  listeners.forEach((listener) => listener(colors));
}

export function subscribeSavedColors(listener: (colors: string[]) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** #rgb or #rrggbb → #rrggbb lowercase. Other strings are ignored. */
export function normalizeHexColor(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const value = raw.trim();
  const match = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(value);
  if (!match) return null;
  const hex = match[1];
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : hex;
  return `#${full.toLowerCase()}`;
}

export function readSavedColors(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    const colors: string[] = [];
    for (const item of parsed) {
      const hex = normalizeHexColor(typeof item === "string" ? item : "");
      if (hex && !colors.includes(hex)) colors.push(hex);
    }
    const next = colors.slice(0, MAX_SAVED);
    if (next.length !== colors.length) writeSavedColors(next);
    return next;
  } catch {
    return [];
  }
}

/** Remember a chosen color. Newest first. Returns the updated list. */
export function rememberColor(raw: string | undefined | null): string[] {
  const hex = normalizeHexColor(raw);
  const current = readSavedColors();
  if (!hex) return current;
  const next = [hex, ...current.filter((color) => color !== hex)].slice(0, MAX_SAVED);
  writeSavedColors(next);
  return next;
}
