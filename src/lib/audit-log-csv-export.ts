import type { HotelAuditLog } from "@/lib/storage";
import type { SupportedLocale } from "@/lib/localized-content";
import { siteText } from "@/lib/site/text";
import { localizeAuditMessage } from "@/lib/team/localize-audit-message";

function csvCell(v: string): string {
  if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

export function buildAuditLogCsvContent(logs: HotelAuditLog[], lang: SupportedLocale = "ja"): string {
  const tr = siteText(lang);
  const lines: string[] = [];
  lines.push([tr("日時"), tr("操作"), tr("メッセージ"), tr("対象種別"), tr("対象ID")].map(csvCell).join(","));
  for (const log of logs) {
    lines.push(
      [log.createdAt, log.action, localizeAuditMessage(log.message, tr), log.targetType ?? "", log.targetId ?? ""]
        .map((v) => csvCell(String(v)))
        .join(",")
    );
  }
  return "\uFEFF" + lines.join("\r\n");
}

export function triggerAuditLogCsvDownload(
  logs: HotelAuditLog[],
  lang: SupportedLocale = "ja",
  filenamePrefix = "infomii-audit-log",
): void {
  const csv = buildAuditLogCsvContent(logs, lang);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  a.href = url;
  a.download = `${filenamePrefix}-${stamp}.csv`;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
