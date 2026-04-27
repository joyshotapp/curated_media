import { currentRuntimeMode, useMockServices } from "./runtimeConfig.js";

async function sendWithResend({ recipients, subject, html, text }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!apiKey || !from) {
    throw new Error("resend_credentials_missing");
  }

  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: recipients,
      subject,
      html,
      text
    })
  });

  if (!resp.ok) {
    throw new Error(`resend_send_failed_${resp.status}`);
  }

  const data = await resp.json();
  return recipients.map((recipient) => ({
    recipient_email: recipient,
    provider: "resend",
    provider_message_id: data.id ?? null,
    status: "sent",
    response_payload: data
  }));
}

function sendWithMock({ recipients }) {
  return recipients.map((recipient, index) => ({
    id: `mock_email_${Date.now()}_${index + 1}`,
    recipient_email: recipient,
    provider: "mock-resend",
    status: "sent",
    event: "sent",
    response_payload: { mock: true, delivered: true }
  }));
}

export async function sendEmailBatch({ recipients, subject, html, text, useMock = useMockServices() }) {
  if (useMock) {
    return {
      mode: useMock ? "mock" : currentRuntimeMode(),
      logs: sendWithMock({ recipients, subject, html, text })
    };
  }

  const logs = await sendWithResend({ recipients, subject, html, text });
  return {
    mode: useMock ? "mock" : currentRuntimeMode(),
    logs
  };
}
