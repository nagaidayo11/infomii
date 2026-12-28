import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AUTH_USERS_WEBHOOK_SECRET_HEADER,
  buildNewUserSlackText,
  decideAuthUsersWebhook,
  isAnonymousAuthUser,
  readWebhookSecretFromHeaders,
  rejectInvalidWebhookSecret,
  secretsMatch,
  slackTextContainsPii,
} from "../src/lib/server/auth-users-webhook.ts";

const SECRET = "test-webhook-secret-value";

function insertPayload(record) {
  return {
    type: "INSERT",
    table: "users",
    schema: "auth",
    record,
    old_record: null,
  };
}

const realUser = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "new.user@example.test",
  phone: "",
  is_anonymous: false,
  raw_user_meta_data: { full_name: "Example User", name: "Example User" },
};

const anonymousUser = {
  id: "22222222-2222-4222-8222-222222222222",
  email: null,
  is_anonymous: true,
};

test("secretsMatch accepts the configured secret and rejects others", () => {
  assert.equal(secretsMatch(SECRET, SECRET), true);
  assert.equal(secretsMatch("wrong-secret", SECRET), false);
  assert.equal(secretsMatch("", SECRET), false);
  assert.equal(secretsMatch(SECRET, ""), false);
});

test("reads the webhook secret from the dedicated header or Bearer token", () => {
  const dedicated = new Headers({ [AUTH_USERS_WEBHOOK_SECRET_HEADER]: SECRET });
  assert.equal(readWebhookSecretFromHeaders(dedicated), SECRET);

  const bearer = new Headers({ authorization: `Bearer ${SECRET}` });
  assert.equal(readWebhookSecretFromHeaders(bearer), SECRET);

  assert.equal(readWebhookSecretFromHeaders(new Headers()), "");
});

test("rejects missing configuration, bad secrets, and invalid payloads", () => {
  assert.deepEqual(
    rejectInvalidWebhookSecret({ configuredSecret: "", providedSecret: SECRET }),
    { action: "reject", status: 503, error: "Webhook secret is not configured" },
  );
  assert.deepEqual(
    rejectInvalidWebhookSecret({ configuredSecret: SECRET, providedSecret: "nope" }),
    { action: "reject", status: 401, error: "Invalid webhook secret" },
  );
  assert.equal(rejectInvalidWebhookSecret({ configuredSecret: SECRET, providedSecret: SECRET }), null);
  assert.deepEqual(
    decideAuthUsersWebhook({
      configuredSecret: "",
      providedSecret: SECRET,
      payload: insertPayload(realUser),
    }),
    { action: "reject", status: 503, error: "Webhook secret is not configured" },
  );
  assert.deepEqual(
    decideAuthUsersWebhook({
      configuredSecret: SECRET,
      providedSecret: "nope",
      payload: insertPayload(realUser),
    }),
    { action: "reject", status: 401, error: "Invalid webhook secret" },
  );
  assert.deepEqual(
    decideAuthUsersWebhook({
      configuredSecret: SECRET,
      providedSecret: SECRET,
      payload: "not-json-object",
    }),
    { action: "reject", status: 400, error: "Invalid webhook payload" },
  );
});

test("notifies for a real auth.users insert and skips anonymous invite users", () => {
  assert.equal(isAnonymousAuthUser(anonymousUser), true);
  assert.equal(isAnonymousAuthUser(realUser), false);

  assert.deepEqual(
    decideAuthUsersWebhook({
      configuredSecret: SECRET,
      providedSecret: SECRET,
      payload: insertPayload(realUser),
    }),
    { action: "notify" },
  );
  assert.deepEqual(
    decideAuthUsersWebhook({
      configuredSecret: SECRET,
      providedSecret: SECRET,
      payload: insertPayload(anonymousUser),
    }),
    { action: "skip", reason: "anonymous" },
  );
});

test("ignores non-insert or non-auth.users events after secret verification", () => {
  assert.deepEqual(
    decideAuthUsersWebhook({
      configuredSecret: SECRET,
      providedSecret: SECRET,
      payload: { ...insertPayload(realUser), type: "UPDATE" },
    }),
    { action: "skip", reason: "ignored_event" },
  );
  assert.deepEqual(
    decideAuthUsersWebhook({
      configuredSecret: SECRET,
      providedSecret: SECRET,
      payload: { ...insertPayload(realUser), schema: "public", table: "profiles" },
    }),
    { action: "skip", reason: "ignored_event" },
  );
});

test("Slack text stays free of email, name, and user id", () => {
  const text = buildNewUserSlackText();
  assert.equal(text.includes(realUser.email), false);
  assert.equal(text.includes(realUser.id), false);
  assert.equal(text.includes("Example User"), false);
  assert.equal(slackTextContainsPii(text, realUser), false);
  assert.equal(slackTextContainsPii(`${text} ${realUser.email}`, realUser), true);
  assert.equal(slackTextContainsPii(`${text} ${realUser.id}`, realUser), true);
  assert.equal(slackTextContainsPii(`${text} Example User`, realUser), true);
});
