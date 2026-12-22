import { cookies, headers } from "next/headers";
import { getVisitorLocaleFromHeader, normalizeLocale } from "@/lib/localized-content";
import { SITE_LANGUAGE_COOKIE } from "@/lib/lp/language-cookie";

export { SITE_LANGUAGE_COOKIE };

export { getVisitorLocaleFromHeader as siteLanguage };

export async function landingLanguage() {
  const explicit = normalizeLocale((await headers()).get("x-infomii-language") ?? "");
  if (explicit) return explicit;
  const stored = normalizeLocale((await cookies()).get(SITE_LANGUAGE_COOKIE)?.value ?? "");
  if (stored) return stored;
  return getVisitorLocaleFromHeader((await headers()).get("accept-language"));
}
