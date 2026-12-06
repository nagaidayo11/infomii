export type CardNavigationContent = {
  linkEnabled?: unknown;
  linkType?: unknown;
  href?: unknown;
  linkUrl?: unknown;
};

export function resolveCardNavigationHref(
  content: CardNavigationContent | undefined,
  editable: boolean,
  resolveGuestHref: (href: string) => string,
): string {
  if (editable || content?.linkEnabled !== true) return "";
  const href =
    typeof content.href === "string"
      ? content.href.trim()
      : typeof content.linkUrl === "string"
        ? content.linkUrl.trim()
        : "";
  if (!href) return "";
  if (content.linkType === "external" || (!content.linkType && /^https?:\/\//i.test(href))) {
    return /^https?:\/\//i.test(href) ? href : "";
  }
  return /^\/(?:p|v)\//.test(href) ? resolveGuestHref(href) : "";
}
