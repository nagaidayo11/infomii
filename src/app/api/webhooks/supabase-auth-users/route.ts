import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_USERS_WEBHOOK_SECRET_ENV,
  buildNewUserSlackText,
  decideAuthUsersWebhook,
  readWebhookSecretFromHeaders,
  rejectInvalidWebhookSecret,
  slackTextContainsPii,
} from "@/lib/server/auth-users-webhook";
import { sendSlackAlert } from "@/lib/server/slack-alert";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const configuredSecret = process.env[AUTH_USERS_WEBHOOK_SECRET_ENV];
  const providedSecret = readWebhookSecretFromHeaders(request.headers);
  const secretReject = rejectInvalidWebhookSecret({ configuredSecret, providedSecret });
  if (secretReject) {
    return NextResponse.json({ error: secretReject.error }, { status: secretReject.status });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const decision = decideAuthUsersWebhook({
    configuredSecret,
    providedSecret,
    payload,
  });

  if (decision.action === "reject") {
    return NextResponse.json({ error: decision.error }, { status: decision.status });
  }
  if (decision.action === "skip") {
    return NextResponse.json({ ok: true, skipped: decision.reason });
  }

  const slackText = buildNewUserSlackText();
  const record =
    payload && typeof payload === "object" && "record" in payload
      ? ((payload as { record?: unknown }).record as Record<string, unknown> | undefined) ?? null
      : null;
  if (slackTextContainsPii(slackText, record)) {
    return NextResponse.json({ error: "Refusing to send a Slack message that contains user data" }, { status: 500 });
  }

  if (!process.env.SLACK_WEBHOOK_URL?.trim()) {
    return NextResponse.json({ error: "Slack webhook is not configured" }, { status: 503 });
  }

  await sendSlackAlert(slackText);
  return NextResponse.json({ ok: true, notified: true });
}
