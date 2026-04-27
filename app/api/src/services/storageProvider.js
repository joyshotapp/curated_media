/**
 * storageProvider.js
 *
 * Unified data-access layer.
 * When USE_MOCK_SERVICES=false, operations go to the configured real database
 * (PostgreSQL via DATABASE_URL first, Supabase REST as legacy fallback).
 * Otherwise falls back to in-memory mockStore.
 *
 * Only core entities (articles, users, behaviors, newsletters, delivery_logs,
 * content_proposals, ingest_runs) are routed to the real database.
 * Ephemeral/workflow state (ingestJobs, reviewLogs, manualChecks, proposals
 * pre-persistence, subscriptions, feedbacks) remain in mockStore regardless of mode.
 */

import { getDatabaseClient } from "./dbClient.js";
import { toNewsletterPatch, toNewsletterRow } from "./newsletterPersistence.js";
import * as mock from "../data/mockStore.js";
import { useMockServices } from "./runtimeConfig.js";

function useReal() {
  return !useMockServices();
}

// ─── Articles ────────────────────────────────────────────────────────────────

export async function listArticles() {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("articles")
      .select("*")
      .order("published_at", { ascending: false });
    if (error) throw error;
    return data;
  }
  return mock.articles;
}

export async function getArticle(id) {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("articles")
      .select("*")
      .eq("id", id)
      .single();
    if (error && error.code !== "PGRST116") throw error;
    return data ?? null;
  }
  return mock.articles.find((a) => a.id === id) ?? null;
}

// Columns known to exist from migration 001 (verified from actual DB responses)
const CORE_COLS = ["id","title","source","url","published_at","author","full_text",
                   "trust_level","topics","entities","importance_score","summary"];

function coreRow(article) {
  const row = {};
  for (const col of CORE_COLS) {
    if (col === "topics" || col === "entities") row[col] = article[col] ?? [];
    else row[col] = article[col] ?? null;
  }
  return row;
}

// Extra columns from later migrations — ordered from oldest to newest
const EXTENDED_COLS = [
  { key: "subtitle",         migration: "003" },
  { key: "deck",             migration: "003" },
  { key: "hero_image_url",   migration: "003" },
  { key: "thumbnail_url",    migration: "003" },
  { key: "image_url",        migration: "003" },
  { key: "image_caption",    migration: "003" },
  { key: "image_credit",     migration: "003" },
  { key: "visual_type",      migration: "003" },
  { key: "key_points",       migration: "003", defaultVal: [] },
  { key: "why_it_matters",   migration: "003" },
  { key: "big_picture",      migration: "003" },
  { key: "what_to_watch",    migration: "003" },
  { key: "read_time_minutes",migration: "003" },
  { key: "media_locked",     migration: "003", defaultVal: false },
  { key: "source_region",    migration: "004" },
  { key: "source_country",   migration: "004" },
  { key: "source_lang",      migration: "004" },
  { key: "content_type",     migration: "004" },
  { key: "sections",         migration: "004", defaultVal: [] },
  { key: "taiwan_angle",     migration: "004" },
  { key: "review_status",    migration: "005" },
  { key: "source_quotes",    migration: "005", defaultVal: [] },
  { key: "fact_check_result",migration: "005" },
  { key: "approved_by",      migration: "005" },
  { key: "approved_at",      migration: "005" },
  { key: "original_content", migration: "005" },
  { key: "status",           migration: "006" },
];

const ARTICLE_MIGRATION_ORDER = [...new Set(EXTENDED_COLS.map((col) => col.migration))];

// Build row including optional extended columns when they have values
function articleRowForMigrations(article, allowedMigrations = ARTICLE_MIGRATION_ORDER) {
  const row = coreRow(article);
  for (const { key, migration, defaultVal } of EXTENDED_COLS) {
    if (allowedMigrations.includes(String(migration)) && article[key] !== undefined) {
      row[key] = article[key] ?? (defaultVal !== undefined ? defaultVal : null);
    }
  }
  return row;
}

function buildArticleTiers(article) {
  const tiers = [];
  for (let keepCount = ARTICLE_MIGRATION_ORDER.length; keepCount >= 0; keepCount -= 1) {
    const allowed = ARTICLE_MIGRATION_ORDER.slice(0, keepCount);
    const row = keepCount === 0 ? coreRow(article) : articleRowForMigrations(article, allowed);
    if (!tiers.some((existing) => JSON.stringify(existing) === JSON.stringify(row))) {
      tiers.push(row);
    }
  }
  return tiers;
}

function isSchemaErr(err) {
  const msg = err?.message?.toLowerCase() ?? "";
  return msg.includes("column") || msg.includes("schema cache");
}

// Progressive fallback: try latest schema first, then strip the newest migration groups.
async function safeInsert(article) {
  const tiers = buildArticleTiers(article);
  let lastErr;
  for (const row of tiers) {
    const { data, error } = await getDatabaseClient().from("articles").insert(row).select().single();
    if (!error) return { ...article, ...data };
    if (!isSchemaErr(error)) throw error;
    lastErr = error;
    console.warn(`[storage] insert schema fallback: ${error.message}`);
  }
  throw lastErr;
}

async function safeUpsert(article) {
  const tiers = buildArticleTiers(article);
  let lastErr;
  for (const row of tiers) {
    const { data, error } = await getDatabaseClient().from("articles").upsert(row).select().single();
    if (!error) return data;
    if (!isSchemaErr(error)) throw error;
    lastErr = error;
    console.warn(`[storage] upsert schema fallback: ${error.message}`);
  }
  throw lastErr;
}

export async function insertArticle(article) {
  if (useReal()) return safeInsert(article);
  mock.articles.push(article);
  return article;
}

export async function upsertArticle(article) {
  if (useReal()) return safeUpsert(article);
  const idx = mock.articles.findIndex(a => a.id === article.id);
  if (idx >= 0) { mock.articles[idx] = { ...mock.articles[idx], ...article }; return mock.articles[idx]; }
  mock.articles.push(article);
  return article;
}

export async function deleteArticle(id) {
  if (useReal()) {
    const { error } = await getDatabaseClient()
      .from("articles")
      .delete()
      .eq("id", id);
    if (error) throw error;
    return;
  }
  mock.articles = mock.articles.filter(a => a.id !== id);
}

export async function findArticleByUrl(url) {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("articles")
      .select("*")
      .eq("url", url)
      .maybeSingle();
    if (error) throw error;
    return data ?? null;
  }
  return mock.articles.find((a) => a.url === url) ?? null;
}

// ─── Users ───────────────────────────────────────────────────────────────────

export async function listUsers() {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("users")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  }
  return mock.users;
}

export async function getUser(id) {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("users")
      .select("*")
      .eq("id", id)
      .single();
    if (error && error.code !== "PGRST116") throw error;
    return data ?? null;
  }
  return mock.users.find((u) => u.id === id) ?? null;
}

export async function upsertUser(user) {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("users")
      .upsert(user, { onConflict: "id" })
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  const idx = mock.users.findIndex((u) => u.id === user.id);
  if (idx >= 0) {
    mock.users[idx] = { ...mock.users[idx], ...user };
    return mock.users[idx];
  }
  mock.users.push(user);
  return user;
}

// ─── Behaviors ───────────────────────────────────────────────────────────────

export async function insertBehavior(behavior) {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("user_behaviors")
      .insert(behavior)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  mock.behaviors.push(behavior);
  return behavior;
}

export async function listBehaviorsByUser(userId) {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("user_behaviors")
      .select("*")
      .eq("user_id", userId)
      .order("occurred_at", { ascending: false });
    if (error) throw error;
    return data;
  }
  return mock.behaviors.filter((b) => b.user_id === userId);
}

export async function listAllBehaviors() {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("user_behaviors")
      .select("*")
      .order("occurred_at", { ascending: false });
    if (error) throw error;
    return data;
  }
  return mock.behaviors;
}

// ─── Newsletters ──────────────────────────────────────────────────────────────

export async function listNewsletters() {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("newsletters")
      .select("*")
      .order("generated_at", { ascending: false });
    if (error) throw error;
    return data;
  }
  return mock.newsletters;
}

export async function getNewsletter(id) {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("newsletters")
      .select("*")
      .eq("id", id)
      .single();
    if (error && error.code !== "PGRST116") throw error;
    return data ?? null;
  }
  return null;
}

export async function insertNewsletter(newsletter) {
  if (useReal()) {
    const row = toNewsletterRow(newsletter);
    const { data, error } = await getDatabaseClient()
      .from("newsletters")
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  mock.newsletters.push(newsletter);
  return newsletter;
}

export async function updateNewsletter(id, patch) {
  const idx = mock.newsletters.findIndex((n) => n.id === id);
  if (idx >= 0) {
    mock.newsletters[idx] = { ...mock.newsletters[idx], ...patch };
  }
  if (useReal()) {
    const dbPatch = toNewsletterPatch(patch);
    if (Object.keys(dbPatch).length === 0) return idx >= 0 ? mock.newsletters[idx] : null;
    const { data, error } = await getDatabaseClient()
      .from("newsletters")
      .update(dbPatch)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  return idx >= 0 ? mock.newsletters[idx] : null;
}

// ─── Delivery Logs ────────────────────────────────────────────────────────────

export async function insertDeliveryLog(log) {
  if (useReal()) {
    const row = {
      id: log.id,
      newsletter_id: log.newsletter_id,
      recipient_email: log.recipient_email,
      provider: log.provider ?? "resend",
      provider_message_id: log.provider_message_id ?? null,
      status: ["queued", "sent", "failed"].includes(log.status) ? log.status : "sent",
      response_payload: log.response_payload ?? {},
    };
    const { data, error } = await getDatabaseClient()
      .from("delivery_logs")
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    mock.deliveryLogs.push({ ...log, ...data });
    return data;
  }
  mock.deliveryLogs.push(log);
  return log;
}

export async function listDeliveryLogs() {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("delivery_logs")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data.map((row) => ({
      ...row,
      event: row.response_payload?.event ?? (row.status === "sent" ? "sent" : row.status),
    }));
  }
  return mock.deliveryLogs;
}

// ─── Content Proposals ────────────────────────────────────────────────────────

export async function insertProposal(proposal) {
  if (useReal()) {
    const row = {
      id: proposal.id,
      user_id: proposal.user_id,
      article_ids: proposal.article_ids ?? proposal.articleIds ?? [],
      proposal_payload: proposal,
      risk_level: proposal.risk_level ?? "low",
      unsupported_claims_count: proposal.unsupported_claims ?? 0,
      approval_status: proposal.approval_status ?? "needs_revision",
    };
    const { data, error } = await getDatabaseClient()
      .from("content_proposals")
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    return proposal;
  }
  mock.proposals.push(proposal);
  return proposal;
}

export async function getProposal(id) {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("content_proposals")
      .select("*")
      .eq("id", id)
      .single();
    if (error && error.code !== "PGRST116") throw error;
    if (!data) return null;
    // Merge DB columns into proposal_payload so callers always have user_id, article_ids, approval_status
    return {
      ...data.proposal_payload,
      id: data.id,
      user_id: data.user_id,
      article_ids: data.article_ids,
      approval_status: data.approval_status,
      approved_by: data.approved_by,
      approved_at: data.approved_at,
    };
  }
  return mock.proposals.find((p) => p.id === id) ?? null;
}

export async function updateProposal(id, patch) {
  if (useReal()) {
    const { error } = await getDatabaseClient()
      .from("content_proposals")
      .update({
        proposal_payload: patch,
        approval_status: patch.approval_status ?? "needs_revision",
        approved_by: patch.approved_by ?? null,
        approved_at: patch.approved_at ?? null,
        updated_at: new Date().toISOString()
      })
      .eq("id", id);
    if (error) throw error;
    return patch;
  }
  const idx = mock.proposals.findIndex((p) => p.id === id);
  if (idx >= 0) {
    mock.proposals[idx] = { ...mock.proposals[idx], ...patch };
    return mock.proposals[idx];
  }
  return null;
}

export async function listProposals() {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("content_proposals")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data.map((r) => r.proposal_payload);
  }
  return mock.proposals;
}

// ─── Ingest Runs ──────────────────────────────────────────────────────────────

export async function insertIngestRun(run) {
  if (useReal()) {
    const row = {
      id: run.id,
      workflow_name: run.workflow_name,
      source_code: run.source_code ?? null,
      status: run.status,
      fetched_count: run.fetched_count ?? 0,
      inserted_count: run.inserted_count ?? 0,
      deduped_count: run.deduped_count ?? 0,
      error_message: run.error_message ?? null,
      started_at: run.started_at ?? new Date().toISOString(),
      finished_at: run.finished_at ?? null,
    };
    const { data, error } = await getDatabaseClient()
      .from("ingest_runs")
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  mock.ingestJobs.push(run);
  return run;
}

export async function updateIngestRun(id, patch) {
  if (useReal()) {
    const row = {
      status: patch.status,
      fetched_count: patch.fetched_count,
      inserted_count: patch.inserted_count,
      deduped_count: patch.deduped_count,
      error_message: patch.error_message,
      finished_at: patch.finished_at,
    };
    Object.keys(row).forEach((key) => row[key] === undefined && delete row[key]);
    const { data, error } = await getDatabaseClient()
      .from("ingest_runs")
      .update(row)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  const idx = mock.ingestJobs.findIndex((job) => job.id === id);
  if (idx >= 0) {
    mock.ingestJobs[idx] = { ...mock.ingestJobs[idx], ...patch };
    return mock.ingestJobs[idx];
  }
  return null;
}

export async function listIngestRuns() {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("ingest_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return data;
  }
  return mock.ingestJobs;
}

// ─── App settings ─────────────────────────────────────────────────────────────

export async function getAppSetting(key) {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("app_settings")
      .select("*")
      .eq("key", key)
      .maybeSingle();
    if (error) throw error;
    return data?.value ?? null;
  }
  return mock.appSettings[key] ?? null;
}

export async function setAppSetting(key, value) {
  if (useReal()) {
    const row = {
      key,
      value,
      updated_at: new Date().toISOString()
    };
    const { data, error } = await getDatabaseClient()
      .from("app_settings")
      .upsert(row, { onConflict: "key" })
      .select()
      .single();
    if (error) throw error;
    return data?.value ?? value;
  }
  mock.appSettings[key] = value;
  return value;
}

// ─── Pass-through: ephemeral state always in mock ─────────────────────────────

export async function listReviewLogs() {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("newsletter_reviews")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data.map((row) => ({ ...row.review_payload, ...row }));
  }
  return mock.reviewLogs;
}

export async function insertReviewLog(review) {
  if (useReal()) {
    const row = {
      id: review.id,
      newsletter_id: review.newsletter_id,
      proposal_id: review.proposal_id ?? null,
      generated_model: review.generated_model ?? "local-generator",
      review_model: review.review_model ?? "local-reviewer",
      review_payload: review,
      numeric_mismatch_count: review.numeric_mismatch_count ?? 0,
      unsupported_claims_count: review.unsupported_claims_count ?? 0,
      citation_missing_count: review.citation_missing_count ?? 0,
      gate_result: review.gate_result,
      created_at: review.created_at ?? new Date().toISOString(),
    };
    const { data, error } = await getDatabaseClient()
      .from("newsletter_reviews")
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    mock.reviewLogs.push({ ...review, ...data });
    return data;
  }
  mock.reviewLogs.push(review);
  return review;
}

export async function listManualChecks() {
  if (useReal()) {
    const { data, error } = await getDatabaseClient()
      .from("manual_send_checks")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  }
  return mock.manualChecks;
}

export async function insertManualCheck(check) {
  if (useReal()) {
    const row = {
      id: check.id,
      newsletter_id: check.newsletter_id,
      checker_name: check.checker_name,
      checklist: check.checklist ?? {},
      all_passed: check.all_passed ?? false,
      notes: check.notes ?? null,
      created_at: check.created_at ?? new Date().toISOString(),
    };
    const { data, error } = await getDatabaseClient()
      .from("manual_send_checks")
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    mock.manualChecks.push({ ...check, ...data });
    return data;
  }
  mock.manualChecks.push(check);
  return check;
}

export const getFeedbacks = () => mock.feedbacks;
export const pushFeedback = (f) => { mock.feedbacks.push(f); return f; };

export const getSubscriptions = () => mock.subscriptions;
export const pushSubscription = (s) => { mock.subscriptions.push(s); return s; };
export const updateSubscription = (userId, patch) => {
  const idx = mock.subscriptions.findIndex((s) => s.userId === userId);
  if (idx >= 0) {
    mock.subscriptions[idx] = { ...mock.subscriptions[idx], ...patch };
    return mock.subscriptions[idx];
  }
  return null;
};

export const getEditors = () => mock.editors;
