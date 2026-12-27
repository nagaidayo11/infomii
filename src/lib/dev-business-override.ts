type AuthLikeUser = {
  email?: string | null;
  app_metadata?: unknown;
  user_metadata?: unknown;
  email_confirmed_at?: string | null;
};

const DEV_ROLES = new Set(["developer", "dev", "admin"]);

function readCsv(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
}

function isOverrideFeatureEnabled(): boolean {
  return (
    process.env.DEV_BUSINESS_OVERRIDE === "true" ||
    process.env.NEXT_PUBLIC_DEV_BUSINESS_OVERRIDE === "true"
  );
}

function isProductionLocked(): boolean {
  const vercelEnv = (process.env.VERCEL_ENV ?? "").toLowerCase();
  if (vercelEnv === "production") {
    return process.env.ALLOW_DEV_BUSINESS_OVERRIDE_IN_PROD !== "true";
  }
  return false;
}

function resolveUserRole(user: AuthLikeUser): string {
  const appMetadata =
    user.app_metadata && typeof user.app_metadata === "object"
      ? (user.app_metadata as Record<string, unknown>)
      : null;
  // user_metadata is editable by the user; never authorize from it.
  const role = appMetadata?.role ?? "";
  return typeof role === "string" ? role.trim().toLowerCase() : "";
}

function resolveAllowEmails(): string[] {
  return [
    ...readCsv(process.env.DEV_BUSINESS_OVERRIDE_EMAILS),
    ...readCsv(process.env.NEXT_PUBLIC_DEV_BUSINESS_OVERRIDE_EMAILS),
  ];
}

/** Allowlisted emails that receive DEV Business override (server + client env). */
export function getDevBusinessOverrideAllowEmails(): string[] {
  return resolveAllowEmails();
}

export function isEmailOnDevBusinessOverrideAllowlist(
  email: string | null | undefined,
): boolean {
  const normalized = email?.trim().toLowerCase() ?? "";
  if (!normalized) return false;
  return resolveAllowEmails().includes(normalized);
}

/**
 * Dev / review Business entitlement used by Plan UI and server quotas.
 *
 * Rules (strictest first):
 * 1. Explicit email allowlist always wins (works in prod when listed).
 * 2. Otherwise feature flag must be on, and production must opt in via
 *    ALLOW_DEV_BUSINESS_OVERRIDE_IN_PROD=true.
 * 3. Then a trusted, administrator-managed app_metadata developer role.
 *    Never elevate arbitrary signed-in users (local/preview can share a live DB).
 *
 * Allowlisted accounts also persist `subscriptions.plan=business` so public
 * guest pages (nav caps, locale, etc.) match the editor override.
 */
export function canUseDevBusinessOverride(user: AuthLikeUser | null | undefined): boolean {
  if (!user) return false;

  const email = user.email?.trim().toLowerCase() ?? "";
  const allowEmails = resolveAllowEmails();
  if (user.email_confirmed_at && email.length > 0 && allowEmails.includes(email)) {
    return true;
  }

  if (!isOverrideFeatureEnabled()) return false;
  if (isProductionLocked()) return false;

  const role = resolveUserRole(user);
  if (DEV_ROLES.has(role)) {
    return true;
  }

  return false;
}
