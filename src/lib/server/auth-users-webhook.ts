import { createHash, timingSafeEqual } from "node:crypto";

export const AUTH_USERS_WEBHOOK_SECRET_ENV = "SUPABASE_AUTH_USERS_WEBHOOK_SECRET";
export const AUTH_USERS_WEBHOOK_SECRET_HEADER = "x-webhook-secret";

export const NEW_USER_SLACK_SUBJECT = "New user signup";
export const NEW_USER_SLACK_MESSAGE = "A new non-anonymous user signed up.";

const PII_KEY_PATTERN =
  /(^id$|email|phone|name|user_id|identity|identities|raw_user_meta_data|raw_app_meta_data)/i;

export type AuthUsersWebhookDecision =
  | { action: "notify" }
  | { action: "skip"; reason: "anonymous" | "ignored_event" }
  | { action: "reject"; status: 400 | 401 | 503; error: string };

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as JsonRecord;
}

function digestSecret(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function secretsMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) {
    return false;
  }
  return timingSafeEqual(digestSecret(provided), digestSecret(expected));
}

export function readWebhookSecretFromHeaders(headers: Headers): string {
  const dedicated = headers.get(AUTH_USERS_WEBHOOK_SECRET_HEADER)?.trim() ?? "";
  if (dedicated) {
    return dedicated;
  }
  const authorization = headers.get("authorization") ?? "";
  if (authorization.startsWith("Bearer ")) {
    return authorization.slice("Bearer ".length).trim();
  }
  return "";
}

export function isAnonymousAuthUser(record: JsonRecord): boolean {
  return record.is_anonymous === true;
}

function collectPiiStrings(value: unknown, keyHint: string, into: string[]): void {
  if (typeof value === "string") {
    if (PII_KEY_PATTERN.test(keyHint) && value.trim()) {
      into.push(value);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectPiiStrings(item, keyHint, into);
    }
    return;
  }
  const nested = asRecord(value);
  if (!nested) {
    return;
  }
  for (const [key, nestedValue] of Object.entries(nested)) {
    collectPiiStrings(nestedValue, key, into);
  }
}

export function slackTextContainsPii(text: string, record: JsonRecord | null): boolean {
  if (!record) {
    return false;
  }
  const values: string[] = [];
  collectPiiStrings(record, "", values);
  return values.some((value) => text.includes(value));
}

export function rejectInvalidWebhookSecret(input: {
  configuredSecret: string | undefined;
  providedSecret: string;
}): Extract<AuthUsersWebhookDecision, { action: "reject" }> | null {
  const configuredSecret = input.configuredSecret?.trim() ?? "";
  if (!configuredSecret) {
    return { action: "reject", status: 503, error: "Webhook secret is not configured" };
  }
  if (!secretsMatch(input.providedSecret, configuredSecret)) {
    return { action: "reject", status: 401, error: "Invalid webhook secret" };
  }
  return null;
}

export function decideAuthUsersWebhook(input: {
  configuredSecret: string | undefined;
  providedSecret: string;
  payload: unknown;
}): AuthUsersWebhookDecision {
  const secretReject = rejectInvalidWebhookSecret(input);
  if (secretReject) {
    return secretReject;
  }

  const payload = asRecord(input.payload);
  if (!payload) {
    return { action: "reject", status: 400, error: "Invalid webhook payload" };
  }

  const type = typeof payload.type === "string" ? payload.type.toUpperCase() : "";
  const schema = typeof payload.schema === "string" ? payload.schema : "";
  const table = typeof payload.table === "string" ? payload.table : "";
  if (type !== "INSERT" || schema !== "auth" || table !== "users") {
    return { action: "skip", reason: "ignored_event" };
  }

  const record = asRecord(payload.record);
  if (!record) {
    return { action: "reject", status: 400, error: "Invalid webhook payload" };
  }
  if (isAnonymousAuthUser(record)) {
    return { action: "skip", reason: "anonymous" };
  }
  return { action: "notify" };
}

export function buildNewUserSlackText(): string {
  return `[Infomii] ${NEW_USER_SLACK_SUBJECT} ${NEW_USER_SLACK_MESSAGE}`;
}
