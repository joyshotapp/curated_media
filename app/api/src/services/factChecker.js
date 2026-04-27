/**
 * factChecker.js
 *
 * Real content integrity verification service.
 * Ensures every piece of published content can be traced back to its original source.
 *
 * Verification layers:
 *   1. Source accessibility — can we still reach the original URL?
 *   2. Number verification — every number in the article exists in the original source
 *   3. Quote verification — attributed quotes exist in the original source
 *   4. Content alignment — the article's claims are supported by source material
 *   5. LLM cross-check — independent LLM verifies content against source (not self-review)
 */

import { callLLM } from "./llmProvider.js";

// ── Utility: extract all meaningful numbers from text ────────────────────────

function extractNumbers(text) {
  if (!text) return [];
  // Capture multi-character units first (百萬/千萬) to avoid partial matches like "1 百".
  const matches = text.match(/[\d,]+\.?\d*\s*(?:billion|million|百萬|千萬|[%％]|兆|億|萬)?/gi) || [];
  return matches
    .map(m => m.replace(/,/g, "").trim())
    .filter(n => {
      if (!n || n.length === 0) return false;
      // 過濾純序號：1. 2. 3. 等（只有單一數字後接句點，無後續小數）
      if (/^\d{1,2}\.$/.test(n)) return false;
      // 過濾單一 1-9 整數（太常見，容易誤判清單序號）
      if (/^\d$/.test(n)) return false;
      // 避免把「百萬」類數字截成「1 百」造成誤判
      if (/^\d+\s*[百千]$/.test(n)) return false;
      return true;
    });
}

// ── Utility: extract quoted statements ──────────────────────────────────────

function extractQuotedStatements(text) {
  if (!text) return [];
  const patterns = [
    /「([^」]+)」/g,
    /「([^」]+)」/g,
    /"([^"]+)"/g,
    /"([^"]+)"/g,
  ];
  const quotes = [];
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[1].length > 5) quotes.push(match[1]);
    }
  }
  return [...new Set(quotes)];
}

// ── Layer 1: Source accessibility check ─────────────────────────────────────

async function checkSourceAccessible(url) {
  if (!url || !url.startsWith("http")) {
    return { accessible: false, reason: "invalid_url" };
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, {
      method: "HEAD",
      signal: controller.signal,
      headers: { "User-Agent": "CuratedMedia-FactChecker/1.0" },
      redirect: "follow"
    });
    clearTimeout(timeout);
    return { accessible: res.ok, status: res.status };
  } catch (err) {
    return { accessible: false, reason: err.message };
  }
}

// ── Layer 2: Number cross-reference ─────────────────────────────────────────

function verifyNumbers(articleText, originalContent) {
  const articleNumbers = extractNumbers(articleText);
  const sourceNumbers = extractNumbers(originalContent);
  const sourceNumberSet = new Set(sourceNumbers);

  const normalizeNumberToken = (token) => {
    if (!token) return null;
    const raw = String(token).toLowerCase().replace(/,/g, "").trim();
    const m = raw.match(/([\d]+\.?\d*)/);
    if (!m) return null;
    let value = Number(m[1]);
    if (!Number.isFinite(value)) return null;

    if (raw.includes("billion")) value *= 1e9;
    else if (raw.includes("million")) value *= 1e6;
    else if (raw.includes("兆")) value *= 1e12;
    else if (raw.includes("億")) value *= 1e8;
    else if (raw.includes("千萬")) value *= 1e7;
    else if (raw.includes("百萬")) value *= 1e6;
    else if (raw.includes("萬")) value *= 1e4;

    return Math.round(value);
  };

  const normalizedSourceValues = new Set(
    sourceNumbers
      .map(normalizeNumberToken)
      .filter((v) => v !== null)
  );

  const verified = [];
  const unverified = [];

  for (const num of articleNumbers) {
    const normalized = num.replace(/\s/g, "");
    const normalizedValue = normalizeNumberToken(num);
    if (
      sourceNumberSet.has(normalized) ||
      sourceNumbers.some(sn => sn.includes(normalized) || normalized.includes(sn)) ||
      (normalizedValue !== null && normalizedSourceValues.has(normalizedValue))
    ) {
      verified.push(num);
    } else {
      unverified.push(num);
    }
  }

  return {
    total: articleNumbers.length,
    verified_count: verified.length,
    unverified_count: unverified.length,
    unverified_numbers: unverified,
    pass: unverified.length === 0
  };
}

// ── Layer 3: Quote verification ─────────────────────────────────────────────

function verifyQuotesFallback(articleText, originalContent) {
  const quotes = extractQuotedStatements(articleText);
  if (quotes.length === 0) return { total: 0, verified_count: 0, unverified_count: 0, pass: true, unverified_quotes: [] };

  const normalizedSource = (originalContent || "").toLowerCase().replace(/\s+/g, " ");
  const verified = [];
  const unverified = [];

  for (const quote of quotes) {
    const normalizedQuote = quote.toLowerCase().replace(/\s+/g, " ");
    const words = normalizedQuote.split(" ").filter(w => w.length > 2);
    const matchRatio = words.filter(w => normalizedSource.includes(w)).length / Math.max(words.length, 1);
    if (matchRatio >= 0.5) {
      verified.push(quote);
    } else {
      unverified.push(quote);
    }
  }

  return {
    total: quotes.length,
    verified_count: verified.length,
    unverified_count: unverified.length,
    unverified_quotes: unverified,
    pass: unverified.length === 0
  };
}

// ── Layer 4: Source quote attribution builder ────────────────────────────────

function buildSourceQuotes(articleText, originalContent, sourceUrl, sourceTitle) {
  const sentences = articleText
    .split(/[。！？\n]/)
    .map(s => s.trim())
    .filter(s => s.length > 10);

  const normalizedSource = (originalContent || "").toLowerCase().replace(/\s+/g, " ");
  const attributions = [];

  for (const sentence of sentences) {
    const words = sentence.toLowerCase().replace(/\s+/g, " ").split(" ").filter(w => w.length > 1);
    if (words.length < 3) continue;

    const matchCount = words.filter(w => normalizedSource.includes(w)).length;
    const ratio = matchCount / words.length;

    if (ratio >= 0.4) {
      attributions.push({
        quote: sentence.slice(0, 100),
        source_url: sourceUrl,
        source_title: sourceTitle || "原始來源",
        confidence: Math.round(ratio * 100)
      });
    }
  }

  return attributions;
}

// ── Layer 6: Plagiarism / insufficient-rewriting check ────────────────────────
// Uses character-level 6-grams. If >70% of the article's 6-grams exist verbatim
// in the source, the article is considered insufficiently rewritten.

function checkPlagiarism(articleText, originalContent) {
  if (!originalContent || originalContent.length < 50) {
    return { checked: false, reason: "no_original_content" };
  }
  const NGRAM = 6;
  const THRESHOLD = 0.70;

  const buildNgramSet = (text) => {
    const clean = text.replace(/\s+/g, "").toLowerCase();
    const set = new Set();
    for (let i = 0; i <= clean.length - NGRAM; i++) set.add(clean.slice(i, i + NGRAM));
    return set;
  };

  const sourceNgrams = buildNgramSet(originalContent);
  const articleClean = articleText.replace(/\s+/g, "").toLowerCase();
  let match = 0;
  let total = 0;
  for (let i = 0; i <= articleClean.length - NGRAM; i++) {
    total++;
    if (sourceNgrams.has(articleClean.slice(i, i + NGRAM))) match++;
  }
  const ratio = total > 0 ? match / total : 0;
  return {
    checked: true,
    similarity_ratio: Math.round(ratio * 100) / 100,
    pass: ratio < THRESHOLD,
    threshold: THRESHOLD,
  };
}

// ── Layer 7: Legal / defamation sensitivity check (LLM-based) ─────────────────

async function checkLegalSensitivity(articleText) {
  if (!articleText || articleText.length < 20) {
    return { available: false, reason: "no_article_text" };
  }
  const result = await callLLM(
    "t09_editorial",
    `你是媒體法務顧問，負責在文章發布前進行法律風險審查。
請審查以下文章是否存在以下風險，若不存在請如實回答 verdict=pass。

審查項目：
1. 誹謗（對具名個人或機構作出未經核實的負面指控）
2. 未經定罪的犯罪指控（將特定人士描述為犯罪者，但無司法裁決依據）
3. 誤導性財務建議或隱含投資建議
4. 未標明出處的健康/醫療主張
5. 涉及未成年人的識別性描述

文章內容：
${articleText.slice(0, 4000)}

請以 JSON 格式回答（只輸出 JSON，不要有其他文字）：
{
  "has_legal_risk": <true|false>,
  "issues": [
    {
      "type": "<defamation|unverified_crime|financial_advice|health_claim|minor_involved|other>",
      "severity": "<error|warning>",
      "detail": "<具體說明，30字以內>"
    }
  ],
  "verdict": "<pass|warning|fail>",
  "summary": "<整體法律風險摘要，50字以內>"
}`,
    { maxTokens: 2000 }
  );

  if (!result || typeof result.verdict !== "string") {
    return { available: false, reason: "llm_legal_check_failed" };
  }
  return {
    available: true,
    has_legal_risk: result.has_legal_risk,
    issues: result.issues || [],
    verdict: result.verdict,
    summary: result.summary,
  };
}

// ── Layer 8: LLM semantic quote verification ──────────────────────────────────
// Replaces the word-frequency approach with semantic LLM matching.

async function verifyQuotesSemantic(articleText, originalContent, sourceUrl) {
  const quotes = extractQuotedStatements(articleText);
  if (quotes.length === 0) {
    return { total: 0, verified_count: 0, unverified_count: 0, pass: true, unverified_quotes: [], method: "no_quotes" };
  }
  if (!originalContent || originalContent.length < 50) {
    return {
      total: quotes.length, verified_count: 0,
      unverified_count: quotes.length, pass: false,
      unverified_quotes: quotes, method: "no_source_content",
    };
  }

  const result = await callLLM(
    "t07_review",
    `你是引用核查員。判斷文章中每一條引用是否能在原始來源中找到語意對應的內容（不必逐字相同，意思一致即可視為核實）。

原始來源（${sourceUrl}）：
${originalContent.slice(0, 3000)}

文章中的引用：
${quotes.map((q, i) => `${i + 1}. 「${q}」`).join("\n")}

請以 JSON 格式回答（只輸出 JSON）：
{
  "results": [
    {
      "quote": "<引用文字>",
      "found": <true|false>,
      "match_type": "<exact|paraphrase|not_found>",
      "note": "<簡短說明>"
    }
  ]
}`,
    { maxTokens: 1500 }
  );

  if (!result || !Array.isArray(result.results)) {
    // LLM failed — fall back to word-frequency method
    return { ...verifyQuotesFallback(articleText, originalContent), method: "fallback_word_frequency" };
  }

  const verified = result.results.filter((r) => r.found);
  const unverified = result.results.filter((r) => !r.found);
  return {
    total: quotes.length,
    verified_count: verified.length,
    unverified_count: unverified.length,
    unverified_quotes: unverified.map((r) => r.quote),
    pass: unverified.length === 0,
    method: "llm_semantic",
  };
}

// ── Layer 5: LLM cross-check (independent reviewer, NOT self-review) ────────

async function llmCrossCheck(articleText, originalContent, sourceUrl) {
  if (!originalContent || originalContent.length < 50) {
    return { available: false, reason: "no_original_content_for_comparison" };
  }

  const result = await callLLM(
    "t07_review",
    `你是獨立事實核查員。你的唯一工作是比對「文章內容」與「原始來源」是否一致。

重要規則：
- 你只能判斷文章內容是否被原始來源支持
- 如果文章中有任何數據、事實、引用不在原始來源中，必須標記為問題
- 不要自己補充知識，只根據原始來源判斷

原始來源（${sourceUrl}）：
${originalContent.slice(0, 3000)}

文章內容：
${articleText.slice(0, 3000)}

請以 JSON 格式回答（只輸出 JSON）：
{
  "alignment_score": <0-100 整數，100=完全一致>,
  "fabricated_claims": [<文章中存在但原始來源中找不到的主張，列表>],
  "distorted_facts": [<文章中歪曲了原始來源意思的主張，列表>],
  "missing_context": [<文章省略了原始來源中重要脈絡的部分，列表>],
  "verdict": <"pass"|"warning"|"fail">,
  "explanation": "<簡要說明>"
}`
  );

  if (!result || typeof result.alignment_score !== "number") {
    return { available: false, reason: "llm_check_failed" };
  }

  return {
    available: true,
    alignment_score: result.alignment_score,
    fabricated_claims: result.fabricated_claims || [],
    distorted_facts: result.distorted_facts || [],
    missing_context: result.missing_context || [],
    verdict: result.verdict,
    explanation: result.explanation
  };
}

// ── Public API: Run full fact check on an article ───────────────────────────

export async function runFactCheck(article) {
  const articleText = article.full_text || "";
  const originalContent = article.original_content || "";
  const sourceUrl = article.url || "";
  const sourceTitle = article.source || "";

  const plagiarismCheck = checkPlagiarism(articleText, originalContent);
  const [sourceCheck, numberCheck, quoteCheck, llmCheck, legalCheck] = await Promise.all([
    checkSourceAccessible(sourceUrl),
    Promise.resolve(verifyNumbers(articleText, originalContent)),
    verifyQuotesSemantic(articleText, originalContent, sourceUrl),
    llmCrossCheck(articleText, originalContent, sourceUrl),
    checkLegalSensitivity(articleText)
  ]);

  const sourceQuotes = buildSourceQuotes(articleText, originalContent, sourceUrl, sourceTitle);

  const issues = [];

  if (!sourceCheck.accessible) {
    issues.push({ severity: "warning", type: "source_inaccessible", detail: `原始來源 URL 無法存取 (${sourceCheck.reason || sourceCheck.status})` });
  }
  if (!numberCheck.pass) {
    issues.push({
      severity: "error",
      type: "unverified_numbers",
      detail: `以下數字無法在原始來源中驗證：${numberCheck.unverified_numbers.join("、")}`
    });
  }
  if (!quoteCheck.pass) {
    issues.push({
      severity: "warning",
      type: "unverified_quotes",
      detail: `以下引用無法在原始來源中找到：${quoteCheck.unverified_quotes.slice(0, 3).join("；")}`
    });
  }
  if (llmCheck.available && llmCheck.verdict === "fail") {
    issues.push({
      severity: "error",
      type: "content_misalignment",
      detail: llmCheck.explanation || "LLM 核查認為內容與來源不一致"
    });
    for (const claim of (llmCheck.fabricated_claims || [])) {
      issues.push({ severity: "error", type: "fabricated_claim", detail: claim });
    }
  }
  if (llmCheck.available && llmCheck.verdict === "warning") {
    for (const ctx of (llmCheck.missing_context || [])) {
      issues.push({ severity: "warning", type: "missing_context", detail: ctx });
    }
  }

  if (!originalContent || originalContent.length < 20) {
    issues.push({
      severity: "error",
      type: "no_original_content",
      detail: "缺少原始來源內容，無法進行完整事實核查。文章必須保留原始來源全文以供比對。"
    });
  }

  // Layer 6: Plagiarism / insufficient rewriting
  if (plagiarismCheck.checked && !plagiarismCheck.pass) {
    issues.push({
      severity: "error",
      type: "insufficient_rewriting",
      detail: `文章與原始來源重複率過高（${Math.round(plagiarismCheck.similarity_ratio * 100)}%，媒體標準上限 70%），改寫不足，不符合對外發布標準。`
    });
  }

  // Layer 7: Legal sensitivity
  if (legalCheck.available && legalCheck.verdict === "fail") {
    issues.push({
      severity: "error",
      type: "legal_risk",
      detail: `法律風險核查未通過：${legalCheck.summary || "請修正後重新核查"}`
    });
    for (const li of (legalCheck.issues || [])) {
      if (li.severity === "error") {
        issues.push({ severity: "error", type: `legal_${li.type}`, detail: li.detail });
      }
    }
  } else if (legalCheck.available && legalCheck.verdict === "warning") {
    for (const li of (legalCheck.issues || [])) {
      issues.push({ severity: "warning", type: `legal_${li.type}`, detail: li.detail });
    }
  }

  const hasErrors = issues.some(i => i.severity === "error");
  const status = hasErrors ? "fail" : issues.length > 0 ? "warning" : "pass";

  return {
    status,
    checked_at: new Date().toISOString(),
    checks: {
      source_accessible: sourceCheck.accessible,
      numbers_verified: numberCheck.pass,
      quotes_verified: quoteCheck.pass,
      plagiarism_pass: plagiarismCheck.checked ? plagiarismCheck.pass : null,
      legal_pass: legalCheck.available ? legalCheck.verdict !== "fail" : null,
      llm_alignment: llmCheck.available ? llmCheck.alignment_score : null,
      llm_verdict: llmCheck.available ? llmCheck.verdict : "unavailable",
      has_original_content: Boolean(originalContent && originalContent.length >= 20)
    },
    numbers: numberCheck,
    quotes: quoteCheck,
    plagiarism: plagiarismCheck,
    legal_check: legalCheck,
    llm_review: llmCheck,
    source_quotes: sourceQuotes,
    issues,
    issue_count: issues.length,
    error_count: issues.filter(i => i.severity === "error").length,
    warning_count: issues.filter(i => i.severity === "warning").length
  };
}
