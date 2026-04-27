import { buildQualityGate, buildQualityMetrics, detectLanguage, findDuplicateArticle, inferTopics, stableHash } from "./pipelineUtils.js";
import { ingestPodcastSource, ingestWebSource, ingestYouTubeSource } from "./sourceAdapters.js";
import { getCachedIngest, setCachedIngest } from "./ingestCache.js";
import { callLLM } from "./llmProvider.js";
import { resolveSourceMeta } from "./sourceRegionMap.js";
import { buildContentTypeChoiceText, getEnabledContentTypes } from "./contentTypeRegistry.js";

// ── Rule-based fallbacks (always available) ───────────────────────────────────

function summarizeText(text = "") {
  const normalized = text.replace(/\s+/g, " ").trim();
  return normalized.slice(0, 120);
}

function extractEntities(text = "") {
  const numbers = text.match(/\d+(\.\d+)?%?/g) || [];
  const years = text.match(/\b20\d{2}\b/g) || [];
  const orgHints = text.match(/[A-Za-z]{2,}(?:\s[A-Za-z]{2,})?/g) || [];
  return [
    ...numbers.slice(0, 6).map((n) => ({ type: "number", text: n })),
    ...years.slice(0, 3).map((y) => ({ type: "time", text: y })),
    ...orgHints.slice(0, 4).map((o) => ({ type: "org_hint", text: o }))
  ];
}

function scoreImportance(text = "") {
  if (text.length > 1200) return 9;
  if (text.length > 600) return 8;
  if (text.length > 300) return 7;
  return 5;
}

// ── T05 LLM enrichment (with per-step fallback) ───────────────────────────────

async function llmExtractTopicsEntities(text, contentTypes) {
  const snippet = text.slice(0, 3000);
  const allowedTypes = buildContentTypeChoiceText(contentTypes);
  const result = await callLLM(
    "t05_extract",
    `從以下文章中，以 JSON 格式提取：
- topics: 從以下六大分類中選出 1-3 個最相關的：「AI 策略與治理」「企業 AI 導入」「AI 技術突破」「AI 應用場景」「AI 人才與組織」「AI 投資與市場」
- entities: 重要數字、年份、組織名稱的陣列，每項格式 {"type":"number"|"time"|"org","text":"..."}
- content_type: 從以下選一個最符合的：${allowedTypes}

只輸出合法 JSON，不要任何說明文字。

文章：
${snippet}`
  );
  if (!result || !Array.isArray(result.topics)) return null;
  return result;
}

async function llmScoreAndSummarize(text, title = "") {
  const snippet = text.slice(0, 3000);
  const result = await callLLM("t05_score", [
    {
      role: "system",
      content:
        "你是商業情報分析師，專門評估文章對企業決策的重要性並撰寫繁體中文摘要。只輸出合法 JSON，不要任何說明文字。"
    },
    {
      role: "user",
      content: `分析以下文章，回傳 JSON：
- importance_score: 1-10 整數（1=瑣碎，10=對企業決策極為關鍵）
- summary: 繁體中文 2-3 句摘要，點出商業意義

標題：${title}
內文：${snippet}`
    }
  ]);
  if (!result || typeof result.importance_score !== "number") return null;
  return result;
}

export async function runMultiSourceIngest(payload) {
  const { sourceType, url, transcript, existingArticles = [], contentTypes } = payload;
  const startedAt = Date.now();
  const cacheKey = stableHash(JSON.stringify({ sourceType, url, transcript }));
  const cached = getCachedIngest(cacheKey);
  let result;
  let cacheHit = false;

  if (cached) {
    result = cached;
    cacheHit = true;
  } else {
    if (sourceType === "web") result = await ingestWebSource({ url });
    else if (sourceType === "youtube") result = await ingestYouTubeSource({ url, transcript });
    else if (sourceType === "podcast") result = await ingestPodcastSource({ url, transcript });
    else throw new Error("unsupported_source_type");
    setCachedIngest(cacheKey, result);
  }

  const duplicateCheck = findDuplicateArticle(existingArticles, result.cleaned_text, result.source_url);
  const language = detectLanguage(result.cleaned_text);
  const quality = buildQualityMetrics(result.raw_text, result.cleaned_text, Boolean(duplicateCheck.duplicate));

  const enabledContentTypes = getEnabledContentTypes(contentTypes);

  // T05: LLM enrichment (falls back to rules if mock mode or API error)
  const [llmExtract, llmScore] = await Promise.all([
    llmExtractTopicsEntities(result.cleaned_text, enabledContentTypes),
    llmScoreAndSummarize(result.cleaned_text, result.title || "")
  ]);

  const topics         = llmExtract?.topics        ?? inferTopics(result.cleaned_text);
  const entities       = llmExtract?.entities      ?? extractEntities(result.cleaned_text);
  const allowedTypeIds = new Set(enabledContentTypes.map((item) => item.id));
  const content_type   = allowedTypeIds.has(llmExtract?.content_type) ? llmExtract.content_type : null;
  const importance_score = llmScore?.importance_score ?? scoreImportance(result.cleaned_text);
  const summary        = llmScore?.summary          ?? summarizeText(result.cleaned_text);

  const regionMeta = resolveSourceMeta(result.source_url || url);

  const t05_via_llm = Boolean(llmExtract || llmScore);
  const qualityGate = buildQualityGate({
    sourceType,
    cleanedText: result.cleaned_text,
    segments: result.segments || [],
    summaryBlocks: result.summary_blocks || []
  });

  const output = {
    ...result,
    raw_text: result.raw_text || result.cleaned_text,
    status: quality.is_short_content || !qualityGate.pass ? "needs_review" : "ready",
    duplicate_of: duplicateCheck.duplicate?.id || null,
    t03_ingest: {
      source_type: sourceType,
      source_url: result.source_url,
      fetched_at: new Date().toISOString(),
      fetch_attempts: result.fetch_attempts || 1
    },
    t04_cleaning: {
      language,
      quality,
      quality_gate: qualityGate,
      web_metrics: result.web_metrics || null,
      audio_metrics: result.audio_metrics || null
    },
    t05_understanding: {
      topics,
      entities,
      importance_score,
      summary,
      via_llm: t05_via_llm
    },
    language,
    quality,
    topics,
    summary,
    entities,
    importance_score,
    content_type,
    source_region: regionMeta.source_region,
    source_country: regionMeta.source_country,
    source_lang: regionMeta.source_lang || language,
    performance: {
      duration_ms: Date.now() - startedAt,
      cache_hit: cacheHit
    }
  };
  return output;
}
