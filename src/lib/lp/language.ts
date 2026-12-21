import { cookies, headers } from "next/headers";
import { normalizeLocale } from "@/lib/localized-content";
import { SITE_LANGUAGE_COOKIE } from "@/lib/lp/language-cookie";

export { SITE_LANGUAGE_COOKIE };

export function siteLanguage(header: string | null) {
  const first = header?.split(",").map(entry => {
    const [tag, quality] = entry.trim().split(/\s*;\s*q=/i);
    return { tag, weight: Number(quality ?? 1) };
  }).filter(({ weight }) => weight > 0 && weight <= 1)
    .sort((a, b) => b.weight - a.weight)[0];
  return normalizeLocale(first?.tag ?? "") ?? "en";
}

export async function landingLanguage() {
  const stored = normalizeLocale((await cookies()).get(SITE_LANGUAGE_COOKIE)?.value ?? "");
  if (stored) return stored;
  return siteLanguage((await headers()).get("accept-language"));
}
