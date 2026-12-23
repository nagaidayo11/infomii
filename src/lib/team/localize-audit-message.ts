const PAREN_MESSAGE = /^(.+?)（(.+)）$/;

/** Translate a stored Japanese audit-log message for the current UI language. */
export function localizeAuditMessage(message: string, tr: (source: string) => string): string {
  const exact = tr(message);
  if (exact !== message) return exact;

  const paren = message.match(PAREN_MESSAGE);
  if (paren) {
    const key = `${paren[1]}（{detail}）`;
    const translated = tr(key);
    if (translated !== key) return translated.replace("{detail}", paren[2]);
  }

  const wizard = message.match(/^初回公開ウィザード: (.+?)(?: step(\d+))?$/);
  if (wizard) {
    const key = "初回公開ウィザード: {action}";
    const translated = tr(key);
    if (translated !== key) {
      const step = wizard[2] ? ` ${tr("ステップ")} ${wizard[2]}` : "";
      return `${translated.replace("{action}", wizard[1])}${step}`;
    }
  }

  const login = message.match(/^ログインしました(?:（(.+)）)? \/ (.+)$/);
  if (login) {
    const key = "ログインしました";
    const translated = tr(key);
    if (translated !== key) {
      const ref = login[1] ? ` (${login[1]})` : "";
      return `${translated}${ref} / ${login[2]}`;
    }
  }

  const perf = message.match(/^公開ページ速度計測: (\S+) (\d+(?:\.\d+)?)ms$/);
  if (perf) {
    const key = "公開ページ速度計測: {metric} {ms}ms";
    const translated = tr(key);
    if (translated !== key) {
      return translated.replace("{metric}", perf[1]).replace("{ms}", perf[2]);
    }
  }

  const colon = message.match(/^(.+?): (.+)$/);
  if (colon) {
    const key = `${colon[1]}: {detail}`;
    const translated = tr(key);
    if (translated !== key) return translated.replace("{detail}", colon[2]);
  }

  return message;
}

export function auditDateLocale(lang: string): string {
  if (lang === "en") return "en-US";
  if (lang === "ko") return "ko-KR";
  if (lang === "zh") return "zh-CN";
  if (lang === "zh-TW") return "zh-TW";
  return "ja-JP";
}
