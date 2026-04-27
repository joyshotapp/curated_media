/**
 * costTracker.js
 *
 * Tracks every LLM API call: tokens consumed, provider, task, and USD cost.
 * Writes to DB (llm_cost_log table) for persistence + keeps an in-memory cache
 * for fast summary reads.
 *
 * Pricing reference (per 1M tokens, USD):
 *   OpenAI   gpt-4.1-mini    : $0.40 input / $1.60 output
 *   OpenAI   gpt-4.1-nano    : $0.10 input / $0.40 output
 *   Gemini   2.5-flash-lite  : $0.10 input / $0.40 output
 *   Gemini   2.5-flash       : $0.15 input / $0.60 output
 *   DeepSeek V4-Flash        : $0.14 input / $0.28 output
 *   DeepSeek V4-Pro (限時折扣): $0.435 input / $0.87 output
 */

import { getDatabaseClient } from './dbClient.js'

// ── Pricing table (USD per 1M tokens) ────────────────────────────────────────

const PRICE_TABLE = {
  // OpenAI GPT-4.1 系列（2026 Q1 正式定價）
  "gpt-4.1-mini":          { input: 0.40,  output: 1.60  },
  "gpt-4.1-nano":          { input: 0.10,  output: 0.40  },
  "gpt-4.1":               { input: 2.00,  output: 8.00  },
  // OpenAI GPT-5 系列
  "gpt-5-mini":            { input: 0.25,  output: 2.00  },
  "gpt-5-nano":            { input: 0.05,  output: 0.40  },
  "gpt-4o":                { input: 2.50,  output: 10.00 },
  // Gemini
  "gemini-2.5-flash-lite": { input: 0.10,  output: 0.40  },
  "gemini-2.5-flash":      { input: 0.15,  output: 0.60  },
  "gemini-2.0-flash":      { input: 0.10,  output: 0.40  },
  "gemini-1.5-flash":      { input: 0.075, output: 0.30  },
  // DeepSeek（USD per 1M tokens，官方定價）
  "deepseek-v4-flash":     { input: 0.14,  output: 0.28  }, // $0.14/$0.28 per 1M
  "deepseek-v4-pro":       { input: 0.435, output: 0.87  }, // 75折限時至 2026/05/05；原價 $1.74/$3.48
};

// Task labels for display
export const TASK_LABELS = {
  t05_extract:   "實體/主題提取",
  t05_score:     "重要度評分",
  t06_generate:  "電子報撰寫",
  t07_review:    "事實核查",
  t07a_proposal: "提案結構化",
  t08_article:   "文章成稿撰寫",
  t09_editorial: "編輯品質審查",   // DeepSeek
};

// ── In-memory cache (latest 500 entries for fast reads) ───────────────────────

/** @type {Array<{id, task, model, provider, prompt_tokens, completion_tokens, cost_usd, article_id?, created_at}>} */
const callLog = [];
const CACHE_LIMIT = 500;

let _idCounter    = 0;
let _dbReady      = false; // true after first successful DB bootstrap
let _bootstrapped = false; // prevent double-bootstrap

/** Load recent rows from DB into in-memory cache.
 *  Called lazily on first getCostSummary/getCallLog so that dotenv has time to load. */
async function bootstrapFromDb() {
  if (_bootstrapped) return;
  _bootstrapped = true;
  try {
    const db = getDatabaseClient()
    const rows = await db.query(
      `SELECT id, task, task_label, model, provider, prompt_tokens, completion_tokens,
              total_tokens, cost_usd, article_id, created_at
       FROM public.llm_cost_log
       ORDER BY created_at DESC
       LIMIT $1`,
      [CACHE_LIMIT]
    );
    if (rows.length) {
      // Insert oldest-first so callLog is in chronological order
      callLog.push(...[...rows].reverse().map(r => ({
        ...r,
        cost_usd:   parseFloat(r.cost_usd),
        created_at: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
      })));
      _idCounter = rows[0].id; // keep counter above max DB id
    }
    _dbReady = true;
  } catch (err) {
    console.warn('[costTracker] DB bootstrap failed (will use in-memory only):', err.message);
    _dbReady = true; // mark ready anyway so writes are attempted
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Record a completed LLM call.
 * @param {string} task
 * @param {string} model
 * @param {{ promptTokens: number, completionTokens: number }} usage
 * @param {string} [articleId]
 */
export function recordLLMCall(task, model, usage, articleId = null) {
  if (!usage || (usage.promptTokens == null && usage.completionTokens == null)) return;

  const price = PRICE_TABLE[model] || { input: 0.40, output: 1.60 }; // fallback to gpt-5-mini rate
  const promptTokens     = usage.promptTokens     || 0;
  const completionTokens = usage.completionTokens || 0;

  const inputCost  = (promptTokens     / 1_000_000) * price.input;
  const outputCost = (completionTokens / 1_000_000) * price.output;
  const totalCost  = inputCost + outputCost;

  const provider = model.startsWith("gemini") ? "google"
    : model.startsWith("deepseek") ? "deepseek"
    : "openai";

  const entry = {
    id: ++_idCounter,
    task,
    task_label: TASK_LABELS[task] || task,
    model,
    provider,
    prompt_tokens:     promptTokens,
    completion_tokens: completionTokens,
    total_tokens:      promptTokens + completionTokens,
    cost_usd:          totalCost,
    article_id:        articleId,
    created_at:        new Date().toISOString(),
  };

  callLog.push(entry);
  if (callLog.length > CACHE_LIMIT) callLog.shift(); // keep cache bounded

  // 非同步寫入 DB（fire-and-forget，不阻塞主流程）
  if (_dbReady) {
    getDatabaseClient().query(
      `INSERT INTO public.llm_cost_log
         (task, task_label, model, provider, prompt_tokens, completion_tokens, total_tokens, cost_usd, article_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [task, entry.task_label, model, provider,
       promptTokens, completionTokens, entry.total_tokens,
       totalCost, articleId || null]
    ).catch(err => console.warn('[costTracker] DB write failed:', err.message));
  }
}

/**
 * Get full call log (latest first). Triggers lazy DB bootstrap on first call.
 */
export async function getCallLog(limit = 100) {
  await bootstrapFromDb();
  return [...callLog].reverse().slice(0, limit);
}

/**
 * Aggregate cost summary. Triggers lazy DB bootstrap on first call.
 */
export async function getCostSummary() {
  await bootstrapFromDb();
  const now = new Date();
  const todayStart  = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekStart   = todayStart - (now.getDay() * 86400000);
  const monthStart  = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const totalCost     = callLog.reduce((s, c) => s + c.cost_usd, 0);
  const todayCost     = callLog.filter(c => new Date(c.created_at).getTime() >= todayStart).reduce((s, c) => s + c.cost_usd, 0);
  const weekCost      = callLog.filter(c => new Date(c.created_at).getTime() >= weekStart).reduce((s, c) => s + c.cost_usd, 0);
  const monthCost     = callLog.filter(c => new Date(c.created_at).getTime() >= monthStart).reduce((s, c) => s + c.cost_usd, 0);
  const totalTokens   = callLog.reduce((s, c) => s + c.total_tokens, 0);
  const totalCalls    = callLog.length;

  // By model
  const byModel = {};
  callLog.forEach(c => {
    if (!byModel[c.model]) byModel[c.model] = { calls: 0, tokens: 0, cost_usd: 0 };
    byModel[c.model].calls++;
    byModel[c.model].tokens += c.total_tokens;
    byModel[c.model].cost_usd += c.cost_usd;
  });

  // By task
  const byTask = {};
  callLog.forEach(c => {
    if (!byTask[c.task]) byTask[c.task] = { calls: 0, tokens: 0, cost_usd: 0, label: c.task_label };
    byTask[c.task].calls++;
    byTask[c.task].tokens += c.total_tokens;
    byTask[c.task].cost_usd += c.cost_usd;
  });

  // By provider
  const byProvider = {};
  callLog.forEach(c => {
    if (!byProvider[c.provider]) byProvider[c.provider] = { calls: 0, cost_usd: 0 };
    byProvider[c.provider].calls++;
    byProvider[c.provider].cost_usd += c.cost_usd;
  });

  // Daily breakdown (last 14 days)
  const dailyMap = {};
  callLog.forEach(c => {
    const day = c.created_at.slice(0, 10);
    if (!dailyMap[day]) dailyMap[day] = { date: day, calls: 0, cost_usd: 0, tokens: 0 };
    dailyMap[day].calls++;
    dailyMap[day].cost_usd += c.cost_usd;
    dailyMap[day].tokens += c.total_tokens;
  });
  const dailyBreakdown = Object.values(dailyMap)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  // Estimated monthly projection (based on daily avg)
  const activeDays = Object.keys(dailyMap).length || 1;
  const dailyAvg   = totalCost / activeDays;
  const monthlyProjection = dailyAvg * 30;

  return {
    total_cost_usd:      totalCost,
    today_cost_usd:      todayCost,
    week_cost_usd:       weekCost,
    month_cost_usd:      monthCost,
    total_tokens:        totalTokens,
    total_calls:         totalCalls,
    monthly_projection:  monthlyProjection,
    daily_avg_usd:       dailyAvg,
    by_model:            byModel,
    by_task:             byTask,
    by_provider:         byProvider,
    daily_breakdown:     dailyBreakdown,
    // Pricing reference for UI display
    price_table:         PRICE_TABLE,
  };
}

/**
 * Estimate cost of a prospective call (for UI preview).
 */
export function estimateCost(model, promptTokens, completionTokens) {
  const price = PRICE_TABLE[model] || { input: 0.40, output: 1.60 };
  return ((promptTokens / 1_000_000) * price.input) +
         ((completionTokens / 1_000_000) * price.output);
}

/**
 * Inject mock cost data for demo/testing (when no real LLM calls have been made).
 * Simulates a realistic 7-day history for a newsletter media operation.
 */
export function seedMockCostData() {
  if (callLog.length > 0) return; // only seed if empty

  const tasks = [
    { task: 't05_extract',   model: 'gemini-2.5-flash-lite', prompt: 800,  completion: 200  },
    { task: 't05_score',     model: 'gpt-5-mini',            prompt: 1200, completion: 400  },
    { task: 't06_generate',  model: 'gpt-5-mini',            prompt: 3000, completion: 1500 },
    { task: 't07_review',    model: 'gemini-2.5-flash',      prompt: 2000, completion: 600  },
    { task: 't07a_proposal', model: 'gpt-5-nano',            prompt: 500,  completion: 150  },
    { task: 't09_editorial', model: 'deepseek-v4-flash',     prompt: 2500, completion: 800  },
  ];

  // Simulate 7 days of activity: 3-5 articles/day + 1 newsletter every 2 days
  const now = Date.now();
  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const baseTime = now - (dayOffset * 86400000);
    const articlesPerDay = 3 + Math.floor(Math.random() * 3);

    for (let a = 0; a < articlesPerDay; a++) {
      // Per article: extract + score
      ['t05_extract', 't05_score'].forEach(taskKey => {
        const t = tasks.find(x => x.task === taskKey);
        const jitter = 0.7 + Math.random() * 0.6;
        const entry = {
          id: ++_idCounter,
          task: t.task,
          task_label: TASK_LABELS[t.task],
          model: t.model,
          provider: t.model.startsWith('gemini') ? 'google' : t.model.startsWith('deepseek') ? 'deepseek' : 'openai',
          prompt_tokens:     Math.round(t.prompt * jitter),
          completion_tokens: Math.round(t.completion * jitter),
          total_tokens:      Math.round((t.prompt + t.completion) * jitter),
          cost_usd: 0,
          article_id: null,
          created_at: new Date(baseTime + a * 3600000).toISOString(),
        };
        const price = PRICE_TABLE[t.model];
        entry.cost_usd = ((entry.prompt_tokens / 1_000_000) * price.input) +
                         ((entry.completion_tokens / 1_000_000) * price.output);
        callLog.push(entry);
      });
    }

    // Every 2 days: newsletter generation + review
    if (dayOffset % 2 === 0) {
      ['t06_generate', 't07_review', 't07a_proposal'].forEach(taskKey => {
        const t = tasks.find(x => x.task === taskKey);
        const jitter = 0.8 + Math.random() * 0.4;
        const entry = {
          id: ++_idCounter,
          task: t.task,
          task_label: TASK_LABELS[t.task],
          model: t.model,
          provider: t.model.startsWith('gemini') ? 'google' : t.model.startsWith('deepseek') ? 'deepseek' : 'openai',
          prompt_tokens:     Math.round(t.prompt * jitter),
          completion_tokens: Math.round(t.completion * jitter),
          total_tokens:      Math.round((t.prompt + t.completion) * jitter),
          cost_usd: 0,
          article_id: null,
          created_at: new Date(baseTime + 43200000).toISOString(),
        };
        const price = PRICE_TABLE[t.model];
        entry.cost_usd = ((entry.prompt_tokens / 1_000_000) * price.input) +
                         ((entry.completion_tokens / 1_000_000) * price.output);
        callLog.push(entry);
      });
    }
  }
}
