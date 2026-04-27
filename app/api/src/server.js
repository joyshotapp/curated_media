import { randomUUID } from "crypto";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import rateLimit from "express-rate-limit";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, "../../../");

dotenv.config({ path: path.join(workspaceRoot, ".env.local") });

import { rankArticlesForUser } from "./services/recommendation.js";
import { pickEditorStyle } from "./services/styleRouter.js";
import { computeKpis } from "./services/kpi.js";
import { runMultiSourceIngest } from "./services/multiSourcePipeline.js";
import {
  assertAllowedSource,
  getRegistry,
  addSource,
  updateSource,
  removeSource,
  getRegions,
  findSourceByHost
} from "./services/sourceRegistry.js";
import { resolveSourceMeta } from "./services/sourceRegionMap.js";
import { getSourceProfile } from "./services/sourceProfiles.js";
import { createCheckoutSession, applyBillingWebhook } from "./services/billingProvider.js";
import { sendEmailBatch } from "./services/emailProvider.js";
import { getProviderReadiness } from "./services/providerReadiness.js";
import { runFactCheck } from "./services/factChecker.js";
import { runEditorialReview } from "./services/editorialReviewer.js";
import { getCostSummary, getCallLog } from "./services/costTracker.js";
import {
  DEFAULT_CONTENT_TYPES,
  getEnabledContentTypes,
  normalizeContentTypes,
  resolveContentTypeMeta
} from "./services/contentTypeRegistry.js";
import {
  allChecksPassed,
  buildManualChecklist,
  createNewsletterDraft,
  createProposal,
  reviewNewsletter
} from "./services/newsletterWorkflow.js";
import { createArticleDraft } from "./services/articleWriter.js";
import { getArticleApprovalFailure, getApprovalWarnings, getPublishFailure, getNewsletterSendFailure, checkNumberConsistency, checkCitationCoverage } from "./services/workflowGuards.js";
import { generateArticleImage } from "./services/imageGenerator.js";
import * as db from "./services/storageProvider.js";

const app = express();
const port = Number(process.env.PORT || 8787);

// Resolve uploads directory (configurable so Docker can mount a persistent volume)
// workspaceRoot is already defined as 3 levels up from app/api/src
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(workspaceRoot, "uploads");

// CORS: 只允許前端來源。生產環境由 WEB_ORIGIN 控制，開發時允許 localhost:3000
const allowedOrigin = process.env.WEB_ORIGIN || "http://localhost:3000";
app.use(cors({
  origin: (origin, callback) => {
    // 允許無 Origin（例如 Server-side fetch / curl），或匹配允許來源
    if (!origin || origin === allowedOrigin) return callback(null, true);
    callback(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true
}));
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString("utf8");
    }
  })
);

// ─── Rate Limiters ────────────────────────────────────────────────────────────

// 公開端點（feedback / behaviors / profile 寫入）：每個 IP 每分鐘最多 30 次
const publicWriteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "rate_limit_exceeded", message: "請求過於頻繁，請稍後再試。" }
});

// 管理端點 pipeline/ingest（觸發 LLM）：每個 IP 每分鐘最多 10 次
const adminHeavyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "rate_limit_exceeded", message: "LLM 請求過於頻繁，請稍後再試。" }
});

// Serve AI-generated article images as static files
app.use("/uploads", express.static(UPLOADS_DIR));

// ─── Admin Auth Middleware ─────────────────────────────────────────────────────

/**
 * tryAdmin: non-blocking, sets req.isAdmin based on X-Admin-Key header.
 * In local dev (no ADMIN_API_KEY configured + APP_MODE=local) admin is open.
 */
function tryAdmin(req, _res, next) {
  const key = process.env.ADMIN_API_KEY;
  if (key) {
    req.isAdmin = req.headers["x-admin-key"] === key;
  } else {
    req.isAdmin = process.env.APP_MODE === "local";
  }
  next();
}

/**
 * requireAdmin: blocks request with 401/503 if not admin-authenticated.
 * Must be placed after tryAdmin in the middleware chain.
 */
function requireAdmin(req, res, next) {
  if (req.isAdmin) return next();
  if (!process.env.ADMIN_API_KEY) {
    return res.status(503).json({ error: "admin_not_configured" });
  }
  return res.status(401).json({ error: "unauthorized" });
}

app.use(tryAdmin);

function getNormalizedAdminSettings(settings) {
  const source = settings || adminSettings;
  return {
    ...source,
    content_types: normalizeContentTypes(source?.content_types || DEFAULT_CONTENT_TYPES)
  };
}

function decorateArticle(article) {
  const settings = getNormalizedAdminSettings();
  const contentTypeMeta = resolveContentTypeMeta(article?.content_type, settings.content_types);
  return {
    ...article,
    content_type_meta: contentTypeMeta,
    content_type_label: contentTypeMeta?.label || null
  };
}

// ─── Health / Readiness ───────────────────────────────────────────────────────

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    mode: process.env.APP_MODE || "local",
    use_mock: process.env.USE_MOCK_SERVICES !== "false",
    readiness: getProviderReadiness()
  });
});

app.get("/api/system/readiness", (_req, res) => {
  res.json(getProviderReadiness());
});

// ─── Articles ─────────────────────────────────────────────────────────────────

app.get("/api/articles", async (req, res) => {
  try {
    const allArticles = await db.listArticles();
    const user = req.query.userId ? await db.getUser(req.query.userId) : null;
    const behaviors = user ? await db.listBehaviorsByUser(user.id) : [];
    const ranked = rankArticlesForUser(allArticles, user, behaviors);
    const visible = req.isAdmin
      ? ranked
      : ranked.filter(a => {
          // Articles with new integrity workflow: must be approved/published
          if (a.review_status) return a.review_status === "approved" || a.review_status === "published";
          // Legacy articles without review_status: only show if explicitly published
          return a.status === "published";
        });
    res.json({ items: visible.map(decorateArticle) });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/articles/:id", async (req, res) => {
  try {
    const article = await db.getArticle(req.params.id);
    if (!article) return res.status(404).json({ error: "article_not_found" });
    const isVisible = article.review_status
      ? article.review_status === "approved" || article.review_status === "published"
      : article.status === "published";
    if (!req.isAdmin && !isVisible) {
      return res.status(404).json({ error: "article_not_found" });
    }
    const ranked = rankArticlesForUser([article], null);
    return res.json({
      ...decorateArticle(article),
      source_profile: getSourceProfile(article.source, article.source_type),
      recommendation_hint: article.recommendation_reason || ranked[0]?.recommendation_reason || null
    });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── User Profile ─────────────────────────────────────────────────────────────

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

app.get("/api/profile/:userId", async (req, res) => {
  if (!UUID_RE.test(req.params.userId)) {
    return res.status(400).json({ error: "invalid_user_id" });
  }
  try {
    const user = await db.getUser(req.params.userId);
    // Return default profile if user not found (new user experience)
    if (!user) {
      return res.json({
        id: req.params.userId,
        email: "",
        profession: "",
        industry: "",
        company_size: "",
        interests: [],
        expertise_level: "intermediate",
        desired_action: ""
      });
    }
    return res.json(user);
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/profile/:userId", publicWriteLimiter, async (req, res) => {
  if (!UUID_RE.test(req.params.userId)) {
    return res.status(400).json({ error: "invalid_user_id" });
  }
  try {
    const existing = await db.getUser(req.params.userId);
    const base = existing || { id: req.params.userId };
    const updated = await db.upsertUser({
      ...base,
      email:          req.body.email          ?? base.email          ?? "",
      profession:     req.body.profession     ?? base.profession     ?? "",
      industry:       req.body.industry       ?? base.industry       ?? "",
      company_size:   req.body.company_size   ?? base.company_size   ?? "",
      interests:      req.body.interests      ?? base.interests      ?? [],
      expertise_level:req.body.expertise_level?? base.expertise_level?? "intermediate",
      desired_action: req.body.desired_action ?? base.desired_action ?? ""
    });
    return res.json({ ok: true, user: updated });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── Behaviors ────────────────────────────────────────────────────────────────

app.post("/api/behaviors", publicWriteLimiter, async (req, res) => {
  const { user_id, article_id, action, duration_seconds } = req.body;
  if (!user_id || !article_id || !action) {
    return res.status(400).json({ error: "missing_required_fields" });
  }
  if (!UUID_RE.test(user_id) || !UUID_RE.test(article_id)) {
    return res.status(400).json({ error: "invalid_id_format" });
  }
  try {
    await db.insertBehavior({
      user_id,
      article_id,
      action,
      duration_seconds: duration_seconds ?? 0,
      occurred_at: new Date().toISOString()
    });
    const all = await db.listBehaviorsByUser(user_id);
    return res.json({ ok: true, total: all.length });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/behaviors", requireAdmin, async (_req, res) => {
  try {
    const results = await db.listAllBehaviors();
    res.json({ items: results });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── Feedback ─────────────────────────────────────────────────────────────────

app.post("/api/feedback", publicWriteLimiter, (req, res) => {
  const record = {
    id: randomUUID(),
    user_id: req.body.user_id || "unknown",
    score: Number(req.body.score || 0),
    willing_to_pay: Boolean(req.body.willing_to_pay),
    comment: req.body.comment || "",
    created_at: new Date().toISOString()
  };
  db.pushFeedback(record);
  res.json({ ok: true, record });
});

app.get("/api/feedback", requireAdmin, (_req, res) => {
  res.json({ items: db.getFeedbacks() });
});

// ─── KPI / Dashboard ──────────────────────────────────────────────────────────

app.get("/api/kpi", requireAdmin, async (_req, res) => {
  try {
    const [deliveryLogs, behaviors] = await Promise.all([
      db.listDeliveryLogs(),
      db.listAllBehaviors()
    ]);
    res.json(computeKpis({ deliveryLogs, behaviors }));
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/dashboard", requireAdmin, async (_req, res) => {
  try {
    const [proposals, newsletters, deliveryLogs, allUsers, reviewLogs, manualChecks, behaviors] = await Promise.all([
      db.listProposals(),
      db.listNewsletters(),
      db.listDeliveryLogs(),
      db.listUsers(),
      db.listReviewLogs(),
      db.listManualChecks(),
      db.listAllBehaviors()
    ]);
    res.json({
      proposals_count: proposals.length,
      newsletters_count: newsletters.length,
      reviews_count: reviewLogs.length,
      manual_checks_count: manualChecks.length,
      delivery_count: deliveryLogs.length,
      feedback_count: db.getFeedbacks().length,
      kpi: computeKpis({ deliveryLogs, behaviors })
    });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── Billing ──────────────────────────────────────────────────────────────────

app.post("/api/billing/checkout", async (req, res) => {
  try {
    const { session, mode } = await createCheckoutSession({
      userId: req.body.user_id || "u1",
      plan: req.body.plan || "monthly"
    });
    db.pushSubscription(session);
    return res.json({ ok: true, mode, session });
  } catch (error) {
    return res.status(500).json({ error: String(error.message || error) });
  }
});

app.post("/api/billing/webhook", (req, res) => {
  try {
    const result = applyBillingWebhook({
      subscriptions: db.getSubscriptions(),
      body: req.body,
      rawBody: req.rawBody || "",
      signatureHeader: req.headers["stripe-signature"] || ""
    });
    return res.json({ ok: true, ...result });
  } catch (error) {
    return res.status(400).json({ error: String(error.message || error) });
  }
});

// ─── Style Router ─────────────────────────────────────────────────────────────

app.post("/api/style-router", requireAdmin, (req, res) => {
  const style = pickEditorStyle({
    topics: req.body.topics || [],
    userIndustry: req.body.userIndustry || ""
  });
  return res.json({ style });
});

// ─── Proposals ────────────────────────────────────────────────────────────────

app.post("/api/proposals", requireAdmin, async (req, res) => {
  try {
    const user = await db.getUser(req.body.user_id || "u1");
    if (!user) return res.status(404).json({ error: "user_not_found" });

    const allArticles = await db.listArticles();
    const selectedArticles = allArticles.filter((a) => (req.body.article_ids || []).includes(a.id));
    if (selectedArticles.length === 0) {
      return res.status(400).json({ error: "no_articles_selected" });
    }

    const payload = await createProposal({ user, selectedArticles });
    const proposal = {
      id: randomUUID(),
      user_id: user.id,
      article_ids: selectedArticles.map((a) => a.id),
      approval_status: "needs_revision",
      approved_by: null,
      approved_at: null,
      created_at: new Date().toISOString(),
      proposal_payload: payload
    };
    await db.insertProposal(proposal);
    res.json({ ok: true, proposal });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/proposals", requireAdmin, async (_req, res) => {
  try {
    res.json({ items: await db.listProposals() });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/proposals/:id/approve", requireAdmin, async (req, res) => {
  try {
    const proposal = await db.getProposal(req.params.id);
    if (!proposal) return res.status(404).json({ error: "proposal_not_found" });
    const updated = await db.updateProposal(req.params.id, {
      ...proposal,
      approval_status: req.body.status || "approved",
      approved_by: req.body.approved_by || "editor",
      approved_at: new Date().toISOString()
    });
    res.json({ ok: true, proposal: updated });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── Newsletter Workflow ──────────────────────────────────────────────────────

app.post("/api/newsletters/generate", requireAdmin, async (req, res) => {
  try {
    const proposal = await db.getProposal(req.body.proposal_id);
    if (!proposal) return res.status(404).json({ error: "proposal_not_found" });
    if (proposal.approval_status !== "approved") {
      return res.status(400).json({ error: "proposal_not_approved" });
    }

    const user = await db.getUser(proposal.user_id);
    const allArticles = await db.listArticles();
    const selectedArticles = allArticles.filter((a) => proposal.article_ids.includes(a.id));
    const draft = await createNewsletterDraft({ user, selectedArticles, proposalId: proposal.id });
    const newsletter = { id: randomUUID(), ...draft };
    await db.insertNewsletter(newsletter);
    res.json({ ok: true, newsletter });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/newsletters", requireAdmin, async (_req, res) => {
  try {
    res.json({ items: await db.listNewsletters() });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/newsletters/:id", requireAdmin, async (req, res) => {
  try {
    const newsletter = await db.getNewsletter(req.params.id);
    if (!newsletter) return res.status(404).json({ error: "newsletter_not_found" });
    res.json(newsletter);
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/newsletters/:id/review", requireAdmin, async (req, res) => {
  try {
    const newsletter = await db.getNewsletter(req.params.id);
    if (!newsletter) return res.status(404).json({ error: "newsletter_not_found" });
    const proposal = await db.getProposal(newsletter.proposal_id);
    const allArticles = await db.listArticles();
    const selectedArticles = allArticles.filter((a) => proposal.article_ids.includes(a.id));
    const result = await reviewNewsletter({ content: newsletter.content, selectedArticles });
    const review = {
      id: randomUUID(),
      newsletter_id: newsletter.id,
      proposal_id: newsletter.proposal_id,
      created_at: new Date().toISOString(),
      ...result
    };
    await db.insertReviewLog(review);
    const updated = await db.updateNewsletter(req.params.id, {
      review_result: result,
      status: result.gate_result === "pass" ? "review_passed" : "review_failed"
    });
    res.json({ ok: true, review, newsletter: updated });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/reviews", requireAdmin, async (_req, res) => {
  try {
    res.json({ items: await db.listReviewLogs() });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/newsletters/:id/manual-check", requireAdmin, async (req, res) => {
  try {
    const newsletter = await db.getNewsletter(req.params.id);
    if (!newsletter) return res.status(404).json({ error: "newsletter_not_found" });
    const checklist = req.body.checklist || buildManualChecklist(newsletter.review_result);
    const record = {
      id: randomUUID(),
      newsletter_id: newsletter.id,
      checker_name: req.body.checker_name || "operator",
      checklist,
      all_passed: allChecksPassed(checklist),
      created_at: new Date().toISOString()
    };
    await db.insertManualCheck(record);
    const updated = await db.updateNewsletter(req.params.id, {
      manual_check: record,
      status: record.all_passed ? "manual_check_passed" : "manual_check_failed"
    });
    res.json({ ok: true, manual_check: record, newsletter: updated });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/manual-checks", requireAdmin, async (_req, res) => {
  try {
    res.json({ items: await db.listManualChecks() });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/newsletters/:id/send", requireAdmin, async (req, res) => {
  try {
    const newsletter = await db.getNewsletter(req.params.id);
    if (!newsletter) return res.status(404).json({ error: "newsletter_not_found" });
    const sendFailure = getNewsletterSendFailure(newsletter);
    if (sendFailure) {
      return res.status(400).json(sendFailure);
    }

    const recipients = req.body.recipients || ["test1@example.com", "test2@example.com", "test3@example.com"];
    const emailSubject = newsletter.subject || req.body.subject || "Curated Media 測試電子報";
    const providerResult = await sendEmailBatch({
      recipients,
      subject: emailSubject,
      html: `<pre>${newsletter.content}</pre>`,
      text: newsletter.content
    });
    const logs = await Promise.all(
      providerResult.logs.map(async (log) => {
        const entry = {
          ...log,
          id: randomUUID(),
          newsletter_id: newsletter.id,
          created_at: new Date().toISOString()
        };
        await db.insertDeliveryLog(entry);
        return entry;
      })
    );
    await db.updateNewsletter(req.params.id, {
      sent_at: new Date().toISOString(),
      status: "sent"
    });
    const updated = await db.getNewsletter(req.params.id);
    return res.json({ ok: true, mode: providerResult.mode, logs, newsletter: updated });
  } catch (error) {
    return res.status(500).json({ error: String(error.message || error) });
  }
});

app.post("/api/newsletters/:id/simulate-delivery-event", requireAdmin, async (req, res) => {
  try {
    const newsletter = await db.getNewsletter(req.params.id);
    if (!newsletter) return res.status(404).json({ error: "newsletter_not_found" });
    const event = req.body.event || "open";
    const recipients = req.body.recipients || ["demo1@example.com"];
    const logs = await Promise.all(
      recipients.map(async (email) => {
        const entry = {
          id: randomUUID(),
          newsletter_id: newsletter.id,
          recipient_email: email,
          provider: "mock-resend",
          status: event === "sent" ? "sent" : "event",
          event,
          response_payload: { mock: true, event },
          created_at: new Date().toISOString()
        };
        await db.insertDeliveryLog(entry);
        return entry;
      })
    );
    res.json({ ok: true, logs });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── Pipeline / Ingest ────────────────────────────────────────────────────────

app.post("/api/pipeline/ingest", requireAdmin, adminHeavyLimiter, async (req, res) => {
  const sourceType = req.body.sourceType;
  const url = req.body.url || "";
  const transcript = req.body.transcript || "";
  if (!sourceType) {
    return res.status(400).json({ error: "missing_source_type" });
  }

  const whitelist = assertAllowedSource(sourceType, url);
  if (!whitelist.allowed) {
    return res.status(403).json({
      error: "source_not_allowed",
      reason: whitelist.reason,
      host: whitelist.host
    });
  }

  const job = {
    id: randomUUID(),
    workflow_name: "api_ingest",
    source_code: null,
    sourceType,
    sourceUrl: url,
    status: "running",
    started_at: new Date().toISOString()
  };
  await db.insertIngestRun(job);

  try {
    const allArticles = await db.listArticles();
    const settings = getNormalizedAdminSettings();
    const enriched = await runMultiSourceIngest({
      sourceType,
      url,
      transcript,
      existingArticles: allArticles,
      contentTypes: getEnabledContentTypes(settings.content_types)
    });
    let articleId = enriched.duplicate_of;

    if (!articleId) {
      const sourceProfile = getSourceProfile(sourceType.toUpperCase(), sourceType);
      const regionMeta = resolveSourceMeta(enriched.source_url || url);
      articleId = randomUUID();
      await db.insertArticle({
        id: articleId,
        title: enriched.title,
        source: enriched.source_name || enriched.source_title || sourceType.toUpperCase(),
        source_type: sourceType,
        trust_level: sourceProfile.trust_level,
        trust_score: sourceProfile.trust_score,
        status: enriched.status,
        review_status: "draft",
        pipeline: {
          t03_ingest: enriched.t03_ingest,
          t04_cleaning: enriched.t04_cleaning,
          t05_understanding: enriched.t05_understanding
        },
        url: enriched.source_url || `local://${articleId}`,
        topics: enriched.topics || [sourceType],
        importance_score: enriched.importance_score,
        summary: enriched.summary,
        full_text: enriched.cleaned_text,
        original_content: enriched.raw_text || enriched.cleaned_text,
        source_region: enriched.source_region || regionMeta.source_region,
        source_country: enriched.source_country || regionMeta.source_country,
        source_lang: enriched.source_lang || regionMeta.source_lang,
        content_type: enriched.content_type || null,
        taiwan_angle: enriched.taiwan_angle || null,
        // Never store og:image from source pages — those carry third-party copyright (Getty, AP, etc.).
        // hero_image_url is always generated by Gemini below.
        hero_image_url: null,
      });

      // Always generate a Gemini AI image — never use the source's og:image (copyright risk).
      const articleForImage = {
        id: articleId,
        title: enriched.title,
        topics: enriched.topics,
        entities: enriched.entities,
        summary: enriched.summary,
        source_region: enriched.source_region || regionMeta.source_region,
        source_country: enriched.source_country || regionMeta.source_country,
        content_type: enriched.content_type,
      };
      generateArticleImage(articleForImage)
        .then(async (result) => {
          if (!result?.path) return;
          const apiOrigin = process.env.API_PUBLIC_URL || `http://localhost:${port}`;
          const heroUrl   = `${apiOrigin}${result.path}`;
          const stored    = await db.getArticle(articleId);
          if (stored) await db.upsertArticle({ ...stored, hero_image_url: heroUrl, image_relevance: result.relevance || null });
          console.log(`[pipeline] AI hero image generated for article ${articleId}`);
        })
        .catch(e => console.warn(`[pipeline] background image generation failed for ${articleId}: ${e.message}`));
    }

    job.status = "succeeded";
    job.result = {
      article_id: articleId,
      language: enriched.language,
      quality: enriched.quality,
      quality_gate: enriched.t04_cleaning.quality_gate,
      performance: enriched.performance,
      duplicate_of: enriched.duplicate_of
    };
    await db.updateIngestRun(job.id, {
      status: "succeeded",
      fetched_count: 1,
      inserted_count: enriched.duplicate_of ? 0 : 1,
      deduped_count: enriched.duplicate_of ? 1 : 0,
      finished_at: new Date().toISOString()
    });
    return res.json({ ok: true, job, enriched });
  } catch (error) {
    job.status = "failed";
    job.error = String(error.message || error);
    await db.updateIngestRun(job.id, {
      status: "failed",
      error_message: job.error,
      finished_at: new Date().toISOString()
    });
    return res.status(500).json({ ok: false, job });
  }
});

app.get("/api/pipeline/ingest-jobs", requireAdmin, async (_req, res) => {
  try {
    res.json({ items: await db.listIngestRuns() });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── Admin APIs ───────────────────────────────────────────────────────────────

const DEFAULT_ADMIN_SETTINGS = {
  topic_whitelist: ["AI 策略與治理", "企業 AI 導入", "AI 技術突破", "AI 應用場景", "AI 人才與組織", "AI 投資與市場"],
  topic_blacklist: [],
  min_importance_score: 5,
  newsletter_schedule: { day: "monday", hour: 8 },
  newsletter_max_articles: 5,
  llm_enabled: true,
  llm_model: "gpt-5-mini",
  auto_send: false,
  region_mix: {
    north_america: 35,
    europe: 20,
    northeast_asia: 25,
    southeast_asia: 15,
    greater_china: 5
  },
  content_types: DEFAULT_CONTENT_TYPES
};

let adminSettings = getNormalizedAdminSettings(DEFAULT_ADMIN_SETTINGS);
let adminSettingsLoaded = false;

async function ensureAdminSettingsLoaded() {
  if (adminSettingsLoaded) return adminSettings;
  try {
    const stored = await db.getAppSetting("admin_settings");
    if (stored && typeof stored === "object") {
      adminSettings = getNormalizedAdminSettings({ ...DEFAULT_ADMIN_SETTINGS, ...stored });
    } else {
      adminSettings = getNormalizedAdminSettings(DEFAULT_ADMIN_SETTINGS);
      await db.setAppSetting("admin_settings", adminSettings);
    }
  } catch (error) {
    console.warn(`[settings] failed to load persisted admin settings: ${error.message || error}`);
    adminSettings = getNormalizedAdminSettings(DEFAULT_ADMIN_SETTINGS);
  } finally {
    adminSettingsLoaded = true;
  }
  return adminSettings;
}

// ── Editorial Agenda (本期選題局) ─────────────────────────────────────────────
// Tracks the editor's topic choices for the current editorial cycle.
let editorialAgenda = {
  issue_label: "",          // e.g. "2026 W17"
  focus_topics: [],         // topics the editor explicitly chose this cycle
  editorial_angle: "",      // editor's note / editorial direction
  ai_suggestions: [],       // AI-generated topic suggestions (auto-populated)
  article_pool_size: 0,     // how many articles were scanned
  last_scanned_at: null,    // when AI last refreshed suggestions
  updated_at: null
};

// Auto-populate AI suggestions from the latest articles in the system
async function refreshAgendaSuggestions() {
  try {
    const articles = await db.listArticles();
    const topicFreq = {};
    articles.forEach(a => {
      const topics = Array.isArray(a.topics)
        ? a.topics
        : (a.topics || "").split(",").map(t => t.trim()).filter(Boolean);
      topics.forEach(t => { topicFreq[t] = (topicFreq[t] || 0) + 1; });
    });

    const sorted = Object.entries(topicFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([topic, count]) => {
        const related = articles
          .filter(a => {
            const ts = Array.isArray(a.topics)
              ? a.topics
              : (a.topics || "").split(",").map(t => t.trim());
            return ts.includes(topic);
          })
          .sort((a, b) => (b.importance_score || 0) - (a.importance_score || 0));
        return {
          topic,
          article_count: count,
          avg_importance: related.length
            ? Math.round(related.reduce((s, a) => s + (a.importance_score || 5), 0) / related.length * 10) / 10
            : 5,
          top_title: related[0]?.title || null,
          angle_hint: generateAngleHint(topic, related)
        };
      });

    editorialAgenda.ai_suggestions = sorted;
    editorialAgenda.article_pool_size = articles.length;
    editorialAgenda.last_scanned_at = new Date().toISOString();
  } catch (_) {}
}

function generateAngleHint(topic, articles) {
  if (!articles.length) return null;
  const highScore = articles.find(a => (a.importance_score || 0) >= 8);
  if (highScore) return `重大發展：${highScore.title?.slice(0, 40)}…`;
  if (articles.length >= 3) return `本週共 ${articles.length} 則相關報導，值得專題追蹤`;
  return `${articles.length} 則最新動態`;
}

function selectNewsletterArticles(allArticles, settings) {
  const maxArticles = Math.max(1, Math.min(Number(settings?.newsletter_max_articles || 5), 10));
  const trusted = allArticles
    .filter((article) => article.fact_check_result?.status === "pass")
    .filter((article) => article.review_status !== "rejected")
    .sort((a, b) => (b.importance_score || 0) - (a.importance_score || 0));

  const pool = trusted.length
    ? trusted
    : allArticles
        .filter((article) => article.review_status !== "rejected" && article.review_status !== "draft")
        .sort((a, b) => (b.importance_score || 0) - (a.importance_score || 0));

  return pool.slice(0, maxArticles);
}

async function ensureNewsletterOperator() {
  const allUsers = await db.listUsers();
  if (allUsers.length > 0) return allUsers[0];

  const fallbackUser = {
    id: "00000000-0000-0000-0000-000000000001",
    email: "editor@curated.local",
    profession: "總編輯",
    industry: "媒體",
    company_size: "1-10",
    interests: ["AI 策略與治理", "企業 AI 導入", "AI 技術突破"],
    expertise_level: "advanced",
    desired_action: "每週決策摘要"
  };
  return db.upsertUser(fallbackUser);
}

app.get("/api/admin/agenda", requireAdmin, async (_req, res) => {
  await refreshAgendaSuggestions();
  // Auto-set issue label if empty
  if (!editorialAgenda.issue_label) {
    const now = new Date();
    const week = Math.ceil((now - new Date(now.getFullYear(), 0, 1)) / 604800000);
    editorialAgenda.issue_label = `${now.getFullYear()} W${week}`;
  }
  res.json(editorialAgenda);
});

app.post("/api/admin/agenda/refresh", requireAdmin, async (_req, res) => {
  try {
    await refreshAgendaSuggestions();
    if (!editorialAgenda.issue_label) {
      const now = new Date();
      const week = Math.ceil((now - new Date(now.getFullYear(), 0, 1)) / 604800000);
      editorialAgenda.issue_label = `${now.getFullYear()} W${week}`;
    }
    res.json({ ok: true, agenda: editorialAgenda });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.patch("/api/admin/agenda", requireAdmin, async (req, res) => {
  try {
    await ensureAdminSettingsLoaded();
    editorialAgenda = {
      ...editorialAgenda,
      ...req.body,
      updated_at: new Date().toISOString()
    };
    // Sync focus_topics to settings whitelist when editor confirms
    if (req.body.focus_topics && req.body.focus_topics.length > 0) {
      adminSettings = getNormalizedAdminSettings({
        ...adminSettings,
        topic_whitelist: [
          ...new Set([...adminSettings.topic_whitelist, ...req.body.focus_topics])
        ]
      });
      await db.setAppSetting("admin_settings", adminSettings);
    }
    res.json({ ok: true, agenda: editorialAgenda });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/admin/readers", requireAdmin, async (_req, res) => {
  try {
    const users = await db.listUsers();
    res.json({ items: users });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.delete("/api/articles/:id", requireAdmin, async (req, res) => {
  try {
    await db.deleteArticle(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/articles/:id/write-draft", requireAdmin, async (req, res) => {
  try {
    const article = await db.getArticle(req.params.id);
    if (!article) return res.status(404).json({ error: "article_not_found" });

    const settings = getNormalizedAdminSettings();
    const draftResult = await createArticleDraft(article, {
      contentTypes: settings.content_types,
      editorStyle: req.body.editor_style || null
    });
    const updated = await db.upsertArticle(draftResult.article);

    res.json({
      ok: true,
      article: decorateArticle(updated),
      fact_check: draftResult.fact_check_result,
      review_status: draftResult.review_status,
      source_text_length: draftResult.source_text_length
    });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/articles/write-drafts", requireAdmin, async (req, res) => {
  try {
    const limit = Math.max(1, Math.min(Number(req.body.limit || 3), 10));
    const ids = Array.isArray(req.body.ids) ? req.body.ids : null;
    const allArticles = await db.listArticles();
    const settings = getNormalizedAdminSettings();

    const candidates = (ids
      ? allArticles.filter((article) => ids.includes(article.id))
      : allArticles
          .filter((article) =>
            article.review_status !== "published" &&
            article.review_status !== "approved" &&
            Boolean(article.original_content || article.full_text) &&
            (!article.subtitle && !article.deck && !/^##\s+/m.test(article.full_text || ""))
          )
          .sort((a, b) => (b.importance_score || 0) - (a.importance_score || 0))
          .slice(0, limit)
    );

    const results = [];
    for (const article of candidates) {
      try {
        const draftResult = await createArticleDraft(article, {
          contentTypes: settings.content_types
        });
        const updated = await db.upsertArticle(draftResult.article);
        results.push({
          id: article.id,
          ok: true,
          review_status: draftResult.review_status,
          fact_check_status: draftResult.fact_check_result?.status || null,
          article: decorateArticle(updated)
        });
      } catch (error) {
        results.push({
          id: article.id,
          ok: false,
          error: String(error.message || error)
        });
      }
    }

    res.json({
      ok: true,
      requested: ids?.length || limit,
      processed: results.length,
      results
    });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── Article Fact-Check & Approval Workflow ──────────────────────────────────

app.post("/api/articles/:id/fact-check", requireAdmin, async (req, res) => {
  try {
    const article = await db.getArticle(req.params.id);
    if (!article) return res.status(404).json({ error: "article_not_found" });

    const result = await runFactCheck(article);

    const updatedReviewStatus = article.review_status === "draft" ? "pending_review" : article.review_status;
    await db.upsertArticle({
      ...article,
      fact_check_result: result,
      source_quotes: result.source_quotes?.length ? result.source_quotes : (article.source_quotes || []),
      review_status: updatedReviewStatus
    });

    res.json({ ok: true, fact_check: result, review_status: updatedReviewStatus });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// ── 編輯品質審查（DeepSeek V4 Flash）────────────────────────────────────────
app.post("/api/articles/:id/editorial-review", requireAdmin, async (req, res) => {
  try {
    const article = await db.getArticle(req.params.id);
    if (!article) return res.status(404).json({ error: "article_not_found" });

    const result = await runEditorialReview(article);

    // 將結果持久化到 articles 表
    await db.upsertArticle({
      ...article,
      editorial_review: result
    });

    res.json({ ok: true, editorial_review: result });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/articles/:id/approve", requireAdmin, async (req, res) => {
  try {
    const article = await db.getArticle(req.params.id);
    if (!article) return res.status(404).json({ error: "article_not_found" });

    const approvalFailure = getArticleApprovalFailure(article.fact_check_result);
    if (approvalFailure) {
      return res.status(400).json(approvalFailure);
    }

    const approvedBy = req.body.approved_by || "editor";
    const approvalNotes = req.body.approval_notes || null;
    await db.upsertArticle({
      ...article,
      review_status: "approved",
      approved_by: approvedBy,
      approved_at: new Date().toISOString(),
      approval_notes: approvalNotes
    });

    res.json({ ok: true, review_status: "approved", approved_by: approvedBy, ...(approvalNotes ? { approval_notes: approvalNotes } : {}) });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// 允許更新安全欄位（不含稿件內容，那些走各自 Agent 端點）
const PATCH_ALLOWED_FIELDS = new Set([
  "url",           // 文章來源 URL（DB 欄位名稱）
  "hero_image_url",
  "title", "subtitle", "deck", "region", "content_type",
  "taiwan_angle", "key_points", "entities"
]);

app.patch("/api/articles/:id", requireAdmin, async (req, res) => {
  try {
    const article = await db.getArticle(req.params.id);
    if (!article) return res.status(404).json({ error: "article_not_found" });

    const updates = {};
    for (const [key, val] of Object.entries(req.body)) {
      if (PATCH_ALLOWED_FIELDS.has(key)) updates[key] = val;
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({ error: "no_patchable_fields" });
    }

    await db.upsertArticle({ ...article, ...updates });
    res.json({ ok: true, updated: Object.keys(updates) });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// Generate (or regenerate) a hero image for an article using Gemini 3.1 Flash Image Preview.
// If a generated image already exists, returns the cached URL without re-generating.
app.post("/api/articles/:id/generate-image", requireAdmin, async (req, res) => {
  try {
    const article = await db.getArticle(req.params.id);
    if (!article) return res.status(404).json({ error: "article_not_found" });

    // Return cached result unless force=true is passed
    if (article.hero_image_url && req.query.force !== "true") {
      return res.json({ ok: true, hero_image_url: article.hero_image_url, cached: true });
    }

    const imageResult = await generateArticleImage(article);
    if (!imageResult?.path) {
      return res.status(503).json({ error: "image_generation_failed", message: "Gemini image generation returned no result" });
    }

    // Build full public URL using the API origin
    const apiOrigin   = process.env.API_PUBLIC_URL || `http://localhost:${port}`;
    const heroImageUrl = `${apiOrigin}${imageResult.path}`;

    await db.upsertArticle({ ...article, hero_image_url: heroImageUrl, image_relevance: imageResult.relevance || null });
    res.json({ ok: true, hero_image_url: heroImageUrl, image_relevance: imageResult.relevance });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/articles/:id/reject", requireAdmin, async (req, res) => {
  try {
    const article = await db.getArticle(req.params.id);
    if (!article) return res.status(404).json({ error: "article_not_found" });

    await db.upsertArticle({
      ...article,
      review_status: "rejected",
      status: "draft",
      published_at: null,
      approved_by: null,
      approved_at: null
    });

    res.json({ ok: true, review_status: "rejected", reason: req.body.reason || "" });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/articles/:id/publish", requireAdmin, async (req, res) => {
  try {
    const article = await db.getArticle(req.params.id);
    if (!article) return res.status(404).json({ error: "article_not_found" });

    if (article.review_status !== "approved") {
      return res.status(400).json({ error: "approval_required", message: "只有已核准的文章才能發布" });
    }

    // Gate: 發布前置條件（plagiarism / legal / image relevance / fact_check still pass）
    const publishFailure = getPublishFailure(article);
    if (publishFailure) {
      return res.status(400).json(publishFailure);
    }

    // Guard: 發布的文章必須有編輯草稿（中文稿）
    // 判斷依據：full_text 中有 ## 章節標題（代表 AI 已完成中文寫稿），
    // 或有 subtitle/deck/key_points 等編輯欄位。
    const hasEditorialDraft =
      /^##\s+/m.test(article.full_text || "") ||
      Boolean(article.subtitle) ||
      Boolean(article.deck) ||
      (Array.isArray(article.key_points) && article.key_points.length > 0);

    if (!hasEditorialDraft) {
      return res.status(400).json({
        error: "editorial_draft_required",
        message: "文章尚未完成中文撰稿。請先在 AI 編輯室觸發撰稿員，確認中文草稿完成後再發布，避免原文英文直接上線。"
      });
    }

    // Guard: 數字一致性檢查 — 標題/摘要/內文/快速掌握的關鍵金額必須一致
    const numberConsistency = checkNumberConsistency(article);
    if (!numberConsistency.pass) {
      return res.status(400).json({
        error: "number_inconsistency",
        message: "文章數字不一致，請修正後再發布。",
        issues: numberConsistency.issues
      });
    }

    // Guard: 引用覆蓋檢查 — 重大數字主張必須有對應引用
    const citationCoverage = checkCitationCoverage(article);
    if (!citationCoverage.pass) {
      return res.status(400).json({
        error: "citation_insufficient",
        message: "重大數字主張的引用覆蓋不足，請補充引用或移除未驗證數字。",
        issues: citationCoverage.issues
      });
    }

    await db.upsertArticle({
      ...article,
      review_status: "published",
      status: "published",
      published_at: new Date().toISOString()
    });

    res.json({ ok: true, review_status: "published" });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/admin/sources", requireAdmin, (_req, res) => {
  res.json(getRegistry());
});

app.post("/api/admin/sources", requireAdmin, (req, res) => {
  const { type, host, label, region, source_type: stype, lang } = req.body;
  if (!type || !host) return res.status(400).json({ error: "type and host required" });
  addSource(type, host, label, { region, type: stype, lang });
  res.json({ ok: true, registry: getRegistry() });
});

app.get("/api/admin/regions", requireAdmin, (_req, res) => {
  res.json({ items: getRegions() });
});

app.patch("/api/admin/sources", requireAdmin, (req, res) => {
  const { type, host, ...patch } = req.body;
  if (!type || !host) return res.status(400).json({ error: "type and host required" });
  updateSource(type, host, patch);
  res.json({ ok: true, registry: getRegistry() });
});

app.delete("/api/admin/sources", requireAdmin, (req, res) => {
  const { type, host } = req.body;
  if (!type || !host) return res.status(400).json({ error: "type and host required" });
  removeSource(type, host);
  res.json({ ok: true, registry: getRegistry() });
});

app.get("/api/admin/settings", requireAdmin, async (_req, res) => {
  try {
    await ensureAdminSettingsLoaded();
    res.json(getNormalizedAdminSettings());
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.patch("/api/admin/settings", requireAdmin, async (req, res) => {
  try {
    await ensureAdminSettingsLoaded();
    adminSettings = getNormalizedAdminSettings({
      ...adminSettings,
      ...req.body,
      content_types: normalizeContentTypes(req.body.content_types || adminSettings.content_types || DEFAULT_CONTENT_TYPES)
    });
    await db.setAppSetting("admin_settings", adminSettings);
    res.json({ ok: true, settings: getNormalizedAdminSettings() });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.get("/api/admin/costs", requireAdmin, async (req, res) => {
  const summary = await getCostSummary();
  res.json(summary);
});

app.get("/api/admin/costs/log", requireAdmin, async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || "50", 10), 500);
  res.json({ items: await getCallLog(limit) });
});

app.patch("/api/newsletters/:id", requireAdmin, async (req, res) => {
  try {
    const existing = await db.getNewsletter(req.params.id);
    if (!existing) return res.status(404).json({ error: "not_found" });
    const updated = await db.updateNewsletter(req.params.id, req.body);
    res.json({ ok: true, newsletter: updated });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

app.post("/api/newsletters/generate-and-review", requireAdmin, async (req, res) => {
  try {
    await ensureAdminSettingsLoaded();
    const user = await ensureNewsletterOperator();
    const allArticles = await db.listArticles();
    const selectedArticles = selectNewsletterArticles(allArticles, adminSettings);
    if (!selectedArticles.length) {
      return res.status(400).json({ error: "no_articles_for_newsletter" });
    }

    const proposalPayload = await createProposal({ user, selectedArticles });
    const proposal = {
      id: randomUUID(),
      user_id: user.id,
      article_ids: selectedArticles.map((article) => article.id),
      approval_status: "approved",
      approved_by: "system",
      approved_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      proposal_payload: proposalPayload
    };
    await db.insertProposal(proposal);

    const draft = await createNewsletterDraft({
      user,
      selectedArticles,
      proposalId: proposal.id
    });
    const newsletter = await db.insertNewsletter({
      id: randomUUID(),
      subject: "每週精選電子報",
      ...draft
    });

    const reviewResult = await reviewNewsletter({ content: newsletter.content, selectedArticles });
    const review = {
      id: randomUUID(),
      newsletter_id: newsletter.id,
      proposal_id: proposal.id,
      created_at: new Date().toISOString(),
      ...reviewResult
    };
    await db.insertReviewLog(review);

    const updated = await db.updateNewsletter(newsletter.id, {
      review_result: reviewResult,
      status: reviewResult.gate_result === "pass" ? "review_passed" : "review_failed"
    });

    res.json({ ok: true, proposal, review, newsletter: updated });
  } catch (err) {
    res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── 404 catch-all ───────────────────────────────────────────────────────────

app.use((_req, res) => {
  res.status(404).json({ error: "not_found" });
});

// ─── Start ────────────────────────────────────────────────────────────────────

await ensureAdminSettingsLoaded();

app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
  console.log(`Web UI should run separately via Next.js on http://localhost:${process.env.WEB_PORT || 3000}`);
});
