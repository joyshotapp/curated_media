import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

import { createCheckoutSession, applyBillingWebhook, verifyStripeWebhookSignature } from "./billingProvider.js";
import { sendEmailBatch } from "./emailProvider.js";
import { getProviderReadiness } from "./providerReadiness.js";

test("billing provider creates mock checkout session", async () => {
  process.env.USE_MOCK_SERVICES = "true";
  const result = await createCheckoutSession({ userId: "u1", plan: "monthly" });
  assert.equal(result.mode, "mock");
  assert.equal(result.session.status, "created");
});

test("billing webhook updates subscription status", () => {
  process.env.USE_MOCK_SERVICES = "true";
  const subscriptions = [{ session_id: "cs_test_1", status: "created", customer_id: null, subscription_id: null }];
  const result = applyBillingWebhook({
    subscriptions,
    body: { type: "checkout.session.completed", session_id: "cs_test_1" },
    useMock: true
  });
  assert.equal(result.session.status, "active");
});

test("email provider sends mock email batch", async () => {
  process.env.USE_MOCK_SERVICES = "true";
  const result = await sendEmailBatch({
    recipients: ["a@example.com", "b@example.com"],
    subject: "test",
    html: "<p>test</p>",
    text: "test"
  });
  assert.equal(result.mode, "mock");
  assert.equal(result.logs.length, 2);
  assert.equal(result.logs[0].provider, "mock-resend");
});

test("provider readiness reports missing real credentials", () => {
  const readiness = getProviderReadiness(
    {
      BILLING_ENABLED: "true",
      DATABASE_URL: "",
      SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
      SUPABASE_ANON_KEY: "",
      RESEND_API_KEY: "",
      RESEND_FROM: "",
      STRIPE_SECRET_KEY: "",
      STRIPE_WEBHOOK_SECRET: ""
    },
    false
  );

  assert.equal(readiness.mode, "real");
  assert.equal(readiness.providers.database.ready, false);
  assert.ok(readiness.providers.database.missing.includes("DATABASE_URL_OR_SUPABASE_CREDENTIALS"));
  assert.equal(readiness.providers.email.ready, false);
  assert.ok(readiness.providers.email.missing.includes("RESEND_API_KEY"));
  assert.equal(readiness.providers.billing.ready, false);
});

test("provider readiness treats billing as optional when disabled", () => {
  const readiness = getProviderReadiness(
    {
      BILLING_ENABLED: "false",
      DATABASE_URL: "postgresql://postgres:postgres@localhost:54329/curated_media",
      RESEND_API_KEY: "resend-key",
      RESEND_FROM: "newsletter@example.com",
      STRIPE_SECRET_KEY: "",
      STRIPE_WEBHOOK_SECRET: ""
    },
    false
  );

  assert.equal(readiness.providers.database.ready, true);
  assert.equal(readiness.providers.database.provider, "postgres");
  assert.equal(readiness.providers.email.ready, true);
  assert.equal(readiness.providers.billing.ready, true);
  assert.equal(readiness.providers.billing.optional, true);
  assert.equal(readiness.providers.billing.enabled, false);
});

test("provider readiness still supports Supabase fallback", () => {
  const readiness = getProviderReadiness(
    {
      BILLING_ENABLED: "false",
      DATABASE_URL: "",
      SUPABASE_URL: "https://project.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role",
      RESEND_API_KEY: "resend-key",
      RESEND_FROM: "newsletter@example.com"
    },
    false
  );

  assert.equal(readiness.providers.database.ready, true);
  assert.equal(readiness.providers.database.provider, "supabase");
});

test("stripe signature verification passes with valid signature", () => {
  const rawBody = JSON.stringify({
    type: "checkout.session.completed",
    data: { object: { id: "cs_test_123", subscription: "sub_123", customer: "cus_123" } }
  });
  const timestamp = "1700000000";
  const secret = "whsec_test_secret";
  const signature = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const header = `t=${timestamp},v1=${signature}`;

  assert.equal(
    verifyStripeWebhookSignature({ rawBody, signatureHeader: header, secret }),
    true
  );
});

test("billing webhook applies real checkout event with verified signature", () => {
  const body = {
    type: "checkout.session.completed",
    data: { object: { id: "cs_test_123", subscription: "sub_123", customer: "cus_123" } }
  };
  const rawBody = JSON.stringify(body);
  const timestamp = "1700000000";
  const secret = "whsec_test_secret";
  const signature = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const header = `t=${timestamp},v1=${signature}`;
  const subscriptions = [{ session_id: "cs_test_123", status: "created", customer_id: null, subscription_id: null }];

  const result = applyBillingWebhook({
    subscriptions,
    body,
    rawBody,
    signatureHeader: header,
    secret,
    useMock: false
  });

  assert.equal(result.session.status, "active");
  assert.equal(result.session.subscription_id, "sub_123");
  assert.equal(result.session.customer_id, "cus_123");
});
