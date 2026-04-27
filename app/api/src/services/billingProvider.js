import crypto from "node:crypto";

import { currentRuntimeMode, useMockServices } from "./runtimeConfig.js";

function toFormBody(payload) {
  return new URLSearchParams(payload).toString();
}

async function createStripeCheckout({ userId, plan }) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    throw new Error("stripe_secret_missing");
  }

  const resp = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: toFormBody({
      mode: "subscription",
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][product_data][name]": `Curated Media ${plan}`,
      "line_items[0][price_data][recurring][interval]": plan === "yearly" ? "year" : "month",
      "line_items[0][price_data][unit_amount]": plan === "yearly" ? "9900" : "990",
      success_url: "http://localhost:3000/success",
      cancel_url: "http://localhost:3000/cancel",
      client_reference_id: userId
    })
  });

  if (!resp.ok) {
    throw new Error(`stripe_checkout_failed_${resp.status}`);
  }

  const data = await resp.json();
  return {
    session_id: data.id,
    user_id: userId,
    plan,
    status: "created",
    checkout_url: data.url || null,
    customer_id: null,
    subscription_id: null
  };
}

function createMockCheckout({ userId, plan }) {
  return {
    session_id: `cs_test_${Date.now()}`,
    user_id: userId,
    plan,
    status: "created",
    checkout_url: null,
    customer_id: null,
    subscription_id: null
  };
}

export async function createCheckoutSession({ userId, plan, useMock = useMockServices() }) {
  if (useMock) {
    return {
      mode: useMock ? "mock" : currentRuntimeMode(),
      session: createMockCheckout({ userId, plan })
    };
  }

  return {
    mode: useMock ? "mock" : currentRuntimeMode(),
    session: await createStripeCheckout({ userId, plan })
  };
}

export function verifyStripeWebhookSignature({ rawBody = "", signatureHeader = "", secret }) {
  if (!secret) throw new Error("stripe_webhook_secret_missing");
  if (!signatureHeader) throw new Error("stripe_signature_missing");

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((item) => {
      const [key, value] = item.split("=");
      return [key, value];
    })
  );

  const payload = `${parts.t}.${rawBody}`;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const expectedBuffer = Buffer.from(expected, "utf8");
  const actualBuffer = Buffer.from(parts.v1 || "", "utf8");

  if (expectedBuffer.length !== actualBuffer.length) {
    throw new Error("stripe_signature_invalid");
  }
  if (!crypto.timingSafeEqual(expectedBuffer, actualBuffer)) {
    throw new Error("stripe_signature_invalid");
  }

  return true;
}

export function applyBillingWebhook({
  subscriptions,
  body,
  rawBody = "",
  signatureHeader = "",
  secret = process.env.STRIPE_WEBHOOK_SECRET,
  useMock = useMockServices()
}) {
  if (!useMock) {
    verifyStripeWebhookSignature({ rawBody, signatureHeader, secret });
  }

  const eventType = body.type || "checkout.session.completed";
  const object = body.data?.object || {};
  let session = null;

  if (eventType === "checkout.session.completed") {
    const sessionId = body.session_id || object.id;
    session = subscriptions.find((item) => item.session_id === sessionId);
    if (!session) throw new Error("session_not_found");
    session.status = "active";
    session.customer_id = body.customer_id || object.customer || session.customer_id || null;
    session.subscription_id = body.subscription_id || object.subscription || session.subscription_id || null;
  }

  if (eventType === "customer.subscription.deleted") {
    const subscriptionId = body.subscription_id || object.id;
    session = subscriptions.find(
      (item) =>
        (subscriptionId && item.subscription_id === subscriptionId) ||
        (object.customer && item.customer_id === object.customer)
    );
    if (!session) throw new Error("session_not_found");
    session.status = "cancelled";
  }

  if (!session) {
    throw new Error("unsupported_billing_event");
  }

  return {
    mode: useMock ? "mock" : currentRuntimeMode(),
    session,
    eventType
  };
}
