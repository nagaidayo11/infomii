// Identifiers and markup may move but must survive the translation intact.
function protectedParts(text: string) {
  return (text.match(/\]\([^)]+\)|https?:\/\/[^\s<>)\]。、，]+|<\/?[a-zA-Z][^>]*>|\$?\{\{?[\w.-]+\}?\}|%(?:\d+\$)?[sd]|Infomii|(?<![a-zA-Z])(?:Free|Pro|Business)(?![a-zA-Z])|\d+(?:[.,:]\d+)*|\*\*|`[^`]+`/g) ?? []).sort().join("\n");
}

export function preservesContent(source: string, output: unknown): boolean {
  return typeof output === "string" && !!output.trim() && protectedParts(source) === protectedParts(output);
}
