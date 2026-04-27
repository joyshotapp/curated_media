/**
 * llmProvider.js
 * Unified LLM calling layer.
 * - Returns null (not throws) when mock mode is active or when a call fails.
 * - Callers must always implement a rule-based fallback for when null is returned.
 * - Automatically records token usage to costTracker on every real call.
 */
import { useMockServices } from "./runtimeConfig.js";
import { recordLLMCall } from "./costTracker.js";

const OPENAI_ENDPOINT  = process.env.OPENAI_CHAT_ENDPOINT || "https://api.openai.com/v1/chat/completions";
const DEEPSEEK_ENDPOINT = "https://api.deepseek.com/chat/completions";
const GEMINI_BASE       = "https://generativelanguage.googleapis.com/v1beta/models";

// ── Model roster (overridable via env) ────────────────────────────────────────
export const LLM_MODELS = {
  t05_extract:   process.env.LLM_T05_EXTRACT_MODEL   || "gemini-2.5-flash-lite", // entity/topic extraction
  t05_score:     process.env.LLM_T05_SCORE_MODEL     || "gpt-5-mini",            // importance + summary
  t06_generate:  process.env.LLM_T06_GENERATE_MODEL  || "gpt-5-mini",            // newsletter generation
  t07_review:    process.env.LLM_T07_REVIEW_MODEL    || "gemini-2.5-flash",      // fact + citation review
  t07a_proposal: process.env.LLM_T07A_PROPOSAL_MODEL || "gpt-5-nano",            // proposal structuring
  t08_article:   process.env.LLM_T08_ARTICLE_MODEL   || "gpt-5-mini",            // long-form article writing
  t09_editorial: process.env.LLM_T09_EDITORIAL_MODEL || "deepseek-v4-flash",     // editorial quality review
};

function isGeminiModel(model) {
  return model.startsWith("gemini");
}

function isDeepSeekModel(model) {
  return model.startsWith("deepseek");
}

function usesMaxCompletionTokens(model) {
  return /^gpt-5/i.test(model);
}

export function buildOpenAIRequestBody(model, messages, { jsonMode = true, maxTokens = 1500 } = {}) {
  return {
    model,
    messages,
    ...(usesMaxCompletionTokens(model)
      ? { max_completion_tokens: maxTokens }
      : { max_tokens: maxTokens }),
    ...(jsonMode ? { response_format: { type: "json_object" } } : {})
  };
}

// ── Provider calls ────────────────────────────────────────────────────────────

async function callDeepSeek(model, messages, { jsonMode = true, maxTokens = 4000, reasoningEffort = "high" } = {}) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw new Error("DEEPSEEK_API_KEY not set");

  // Thinking Mode 預設啟用；reasoning_effort: "high" 為預設，可改 "max" 換取更細膩推理
  const body = {
    model,
    messages,
    max_tokens: maxTokens,
    thinking: { type: "enabled" },
    reasoning_effort: reasoningEffort,
    ...(jsonMode ? { response_format: { type: "json_object" } } : {})
  };

  const res = await fetch(DEEPSEEK_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`DeepSeek ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || "";

  const usage = data.usage
    ? { promptTokens: data.usage.prompt_tokens || 0, completionTokens: data.usage.completion_tokens || 0 }
    : null;

  return { result: jsonMode ? JSON.parse(text) : text, usage };
}

async function callOpenAI(model, messages, { jsonMode = true, maxTokens = 1500 } = {}) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY not set");

  const body = buildOpenAIRequestBody(model, messages, { jsonMode, maxTokens });

  const res = await fetch(OPENAI_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || "";

  // Capture real token usage from OpenAI response
  const usage = data.usage
    ? {
        promptTokens:     data.usage.prompt_tokens     || 0,
        completionTokens: data.usage.completion_tokens || 0,
      }
    : null;

  return { result: jsonMode ? JSON.parse(text) : text, usage };
}

async function callGemini(model, prompt, { jsonMode = true, maxTokens = 1500 } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY not set");

  const endpoint = `${GEMINI_BASE}/${model}:generateContent?key=${key}`;

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      maxOutputTokens: maxTokens,
      ...(jsonMode ? { responseMimeType: "application/json" } : {})
    }
  };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  if (!text) throw new Error("Gemini returned empty response");

  // Capture real token usage from Gemini response
  const meta = data.usageMetadata;
  const usage = meta
    ? {
        promptTokens:     meta.promptTokenCount     || 0,
        completionTokens: meta.candidatesTokenCount || 0,
      }
    : null;

  return { result: jsonMode ? JSON.parse(text) : text, usage };
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Call an LLM for the given task.
 * @param {"t05_extract"|"t05_score"|"t06_generate"|"t07_review"|"t07a_proposal"|"t08_article"} task
 * @param {string|Array} prompt  string for Gemini, messages array for OpenAI
 * @param {object} options
 * @param {string} [articleId]  optional context for cost attribution
 * @returns {Promise<object|string|null>}  null means "use fallback"
 */
export async function callLLM(task, prompt, options = {}, articleId = null) {
  if (useMockServices()) return null;

  const model = LLM_MODELS[task];
  if (!model) return null;

  try {
    let callResult;

    if (isGeminiModel(model)) {
      const text = typeof prompt === "string"
        ? prompt
        : prompt.map((m) => `[${m.role}]\n${m.content}`).join("\n\n");
      callResult = await callGemini(model, text, options);
    } else if (isDeepSeekModel(model)) {
      const messages = typeof prompt === "string"
        ? [{ role: "user", content: prompt }]
        : prompt;
      callResult = await callDeepSeek(model, messages, options);
    } else {
      const messages = typeof prompt === "string"
        ? [{ role: "user", content: prompt }]
        : prompt;
      callResult = await callOpenAI(model, messages, options);
    }

    // Record token usage & cost (non-blocking)
    if (callResult.usage) {
      recordLLMCall(task, model, callResult.usage, articleId);
    }

    return callResult.result;

  } catch (err) {
    console.warn(`[llm] ${task}(${model}) failed – using rule fallback. ${err.message}`);
    return null;
  }
}
