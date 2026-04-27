import { useMockServices } from "./runtimeConfig.js";

function pickMissing(env, keys) {
  return keys.filter((key) => !env[key]);
}

function billingEnabled(env) {
  return String(env.BILLING_ENABLED || "false").toLowerCase() === "true";
}

function detectDatabaseProvider(env) {
  if (env.DATABASE_URL || env.SUPABASE_DB_URL) return "postgres";
  if (env.SUPABASE_URL && (env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY)) return "supabase";
  return null;
}

export function getProviderReadiness(env = process.env, useMock = useMockServices()) {
  const emailMissing = useMock ? [] : pickMissing(env, ["RESEND_API_KEY", "RESEND_FROM"]);
  const billingOptional = !billingEnabled(env);
  const billingMissing = useMock || billingOptional ? [] : pickMissing(env, ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"]);
  const databaseProvider = useMock ? "mock" : detectDatabaseProvider(env);
  const databaseMissing = useMock || databaseProvider
    ? []
    : ["DATABASE_URL_OR_SUPABASE_CREDENTIALS"];

  return {
    mode: useMock ? "mock" : "real",
    providers: {
      database: {
        provider: databaseProvider,
        ready: databaseMissing.length === 0,
        missing: databaseMissing
      },
      email: {
        ready: emailMissing.length === 0,
        missing: emailMissing
      },
      billing: {
        ready: billingMissing.length === 0,
        optional: billingOptional,
        enabled: !billingOptional,
        missing: billingMissing
      }
    }
  };
}
