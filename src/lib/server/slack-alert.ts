export async function sendSlackAlert(message: string): Promise<void> {
  const slackWebhookUrl = process.env.SLACK_WEBHOOK_URL?.trim();
  if (!slackWebhookUrl) {
    return;
  }

  try {
    await fetch(slackWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: message }),
    });
  } catch {
    // Alert failures must not break core request handling.
  }
}
