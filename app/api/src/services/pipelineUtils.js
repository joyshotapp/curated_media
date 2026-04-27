export function stripHtmlToText(html = "") {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractHtmlTitle(html = "") {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return stripHtmlToText(titleMatch?.[1] || "");
}

/**
 * 從 HTML 中嘗試提取 OG Image / Twitter Card / RSS enclosure 等圖片 URL。
 * 回傳第一個找到的有效 HTTPS 圖片 URL，找不到則回傳 null。
 */
export function extractOgImage(html = "") {
  const patterns = [
    /property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
    /rel=["']image_src["'][^>]+href=["']([^"']+)["']/i,
    /<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image[^"']*["']/i,
    /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
    /<media:content[^>]+url=["']([^"']+)["'][^>]+type=["']image[^"']*["']/i,
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]?.startsWith("http")) return match[1];
  }
  return null;
}

function stripBoilerplateText(text = "") {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !/(cookie|privacy|subscribe|sign up|login|share this|all rights reserved)/i.test(line))
    .join("\n");
}

export function extractMainContentFromHtml(html = "") {
  const articleMatch = html.match(/<(article|main)[^>]*>([\s\S]*?)<\/\1>/i);
  const candidateHtml = articleMatch?.[2] || html;
  const paragraphMatches = [...candidateHtml.matchAll(/<(p|h2|h3|li)[^>]*>([\s\S]*?)<\/\1>/gi)];
  const paragraphs = paragraphMatches
    .map((match) => stripHtmlToText(match[2] || ""))
    .map((line) => line.trim())
    .filter((line) => line.length >= 20);

  const cleanedParagraphs = stripBoilerplateText(paragraphs.join("\n"))
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return {
    title: extractHtmlTitle(html),
    cleanedText: cleanedParagraphs.join(" "),
    paragraphCount: cleanedParagraphs.length,
    extractionMode: articleMatch ? "article_or_main" : "paragraph_fallback"
  };
}

export function detectLanguage(text = "") {
  const sample = text.slice(0, 500);
  if (/[\u4e00-\u9fff]/.test(sample)) return "zh";
  if (/[\u3040-\u309f\u30a0-\u30ff]/.test(sample)) return "ja";
  if (/[\uac00-\ud7a3]/.test(sample)) return "ko";
  if (/[\u0e00-\u0e7f]/.test(sample)) return "th";
  if (/[\u0900-\u097f]/.test(sample)) return "hi";
  return "en";
}

export const LANG_LABELS = {
  en: "英文", zh: "中文", ja: "日文", ko: "韓文",
  th: "泰文", hi: "印地文", de: "德文", fr: "法文",
};

export function tokenizeSentences(text = "") {
  return text
    .split(/[。！？.!?]/)
    .map((x) => x.trim())
    .filter(Boolean);
}

export function chunkSentences(sentences = [], chunkSize = 6) {
  const chunks = [];
  for (let i = 0; i < sentences.length; i += chunkSize) {
    chunks.push(sentences.slice(i, i + chunkSize));
  }
  return chunks;
}

export function summarizeChunk(sentences = [], maxLength = 160) {
  const text = sentences.join(" ").replace(/\s+/g, " ").trim();
  return text.slice(0, maxLength);
}

export function dedupeSequentialSentences(sentences = []) {
  const deduped = [];
  for (const sentence of sentences) {
    if (deduped[deduped.length - 1] !== sentence) {
      deduped.push(sentence);
    }
  }
  return deduped;
}

export function stableHash(text = "") {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16);
}

export function normalizeText(text = "") {
  return text
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function parseRssItems(xml = "") {
  // 支援 RSS 2.0（<item>）與 Atom（<entry>）兩種格式
  const isAtom = /<entry[\s>]/i.test(xml);
  const itemMatches = isAtom
    ? xml.match(/<entry[\s\S]*?<\/entry>/gi) || []
    : xml.match(/<item[\s\S]*?<\/item>/gi) || [];

  return itemMatches.map((item) => {
    const title = (item.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "";
    // Atom: <link rel="alternate" href="URL"/> or <link href="URL"/>
    // RSS:  <link>URL</link>
    let link = "";
    const atomLinkMatch = item.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i)
      || item.match(/<link[^>]*href=["']([^"']+)["']/i);
    if (atomLinkMatch) {
      link = atomLinkMatch[1];
    } else {
      link = (item.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || "";
    }
    const description = (item.match(/<(?:description|summary|content)[^>]*>([\s\S]*?)<\/(?:description|summary|content)>/i) || [])[1] || "";
    const pubDate = (item.match(/<(?:pubDate|published|updated)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated)>/i) || [])[1] || "";

    // Try to extract thumbnail from various RSS image fields
    const thumbPatterns = [
      /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
      /<media:content[^>]+url=["']([^"']+)["'][^>]+type=["']image[^"']*["']/i,
      /<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image[^"']*["']/i,
      /property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    ];
    let thumbnail = null;
    for (const p of thumbPatterns) {
      const m = item.match(p);
      if (m?.[1]?.startsWith("http")) { thumbnail = m[1]; break; }
    }
    // Also check the description HTML for <img> tags
    if (!thumbnail) {
      const imgMatch = description.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (imgMatch?.[1]?.startsWith("http")) thumbnail = imgMatch[1];
    }

    return {
      title: title.replace(/<!\[CDATA\[|\]\]>/g, "").trim(),
      link: link.trim(),
      description: description.replace(/<!\[CDATA\[|\]\]>/g, "").trim(),
      pubDate: pubDate.trim(),
      thumbnail
    };
  });
}

export function inferTopics(text = "") {
  const topicRules = [
    { topic: "AI 策略與治理", pattern: /(ai act|ai 法規|ai 監管|ai safety|ai 安全|治理|governance|regulation|政策|法規|倫理|ethical)/i },
    { topic: "企業 AI 導入", pattern: /(導入|轉型|digital transformation|企業.*ai|ai.*企業|roi|自動化|workflow|生產力|productivity)/i },
    { topic: "AI 技術突破", pattern: /(模型|model|算力|compute|gpu|晶片|chip|半導體|semiconductor|基礎設施|infrastructure|benchmark|parameter)/i },
    { topic: "AI 應用場景", pattern: /(應用|application|醫療|healthcare|金融|fintech|製造|manufacturing|教育|education|零售|retail|農業|logistics)/i },
    { topic: "AI 人才與組織", pattern: /(人才|talent|培訓|training|素養|literacy|組織|organization|hiring|招聘|workforce|勞動力)/i },
    { topic: "AI 投資與市場", pattern: /(投資|investment|融資|funding|估值|valuation|市場|market|ipo|併購|acquisition|創投|venture)/i },
  ];

  const topics = topicRules.filter((r) => r.pattern.test(text)).map((r) => r.topic);
  if (topics.length === 0 && /(ai|人工智慧|machine learning|深度學習|生成式)/i.test(text)) {
    topics.push("AI 技術突破");
  }
  return topics.slice(0, 3);
}

export function buildQualityMetrics(rawText = "", cleanedText = "", duplicateHint = false) {
  const rawLen = rawText.length;
  const cleanedLen = cleanedText.length;
  const reductionRate = rawLen === 0 ? 0 : Number(((rawLen - cleanedLen) / rawLen).toFixed(2));
  const sentenceCount = tokenizeSentences(cleanedText).length;
  return {
    raw_length: rawLen,
    cleaned_length: cleanedLen,
    reduction_rate: reductionRate,
    is_short_content: cleanedLen < 200,
    duplicate_hint: duplicateHint,
    sentence_count: sentenceCount
  };
}

export function buildQualityGate({ sourceType, cleanedText = "", segments = [], summaryBlocks = [] }) {
  const reasons = [];
  const avgCharsPerSegment = segments.length === 0
    ? 0
    : Number((segments.reduce((sum, segment) => sum + (segment.text || "").length, 0) / segments.length).toFixed(2));
  const expectedSummaryBlocks = Math.max(1, Math.ceil(segments.length / 5));
  const summaryCoverageRatio = Number((summaryBlocks.length / expectedSummaryBlocks).toFixed(2));
  const repeatedSegmentRatio = segments.length <= 1
    ? 0
    : Number((1 - new Set(segments.map((segment) => segment.text)).size / segments.length).toFixed(2));

  if (cleanedText.length < 80) reasons.push("content_too_short");
  if ((sourceType === "youtube" || sourceType === "podcast") && segments.length < 2) {
    reasons.push("insufficient_segments");
  }
  if ((sourceType === "youtube" || sourceType === "podcast") && summaryBlocks.length < 1) {
    reasons.push("missing_summary_blocks");
  }
  if ((sourceType === "youtube" || sourceType === "podcast") && avgCharsPerSegment < 8) {
    reasons.push("low_information_density");
  }
  if ((sourceType === "youtube" || sourceType === "podcast") && repeatedSegmentRatio > 0.4) {
    reasons.push("repetitive_transcript");
  }
  if ((sourceType === "youtube" || sourceType === "podcast") && summaryCoverageRatio < 0.8) {
    reasons.push("low_summary_coverage");
  }
  if (sourceType === "web" && tokenizeSentences(cleanedText).length < 3) {
    reasons.push("insufficient_main_content");
  }

  return {
    pass: reasons.length === 0,
    reasons,
    metrics: {
      avg_chars_per_segment: avgCharsPerSegment,
      summary_coverage_ratio: summaryCoverageRatio,
      repeated_segment_ratio: repeatedSegmentRatio
    }
  };
}

export function findDuplicateArticle(existingArticles = [], text = "", url = "") {
  const normalized = normalizeText(text);
  const fingerprint = stableHash(normalized.slice(0, 500));
  const duplicate = existingArticles.find((article) => {
    if (url && article.url === url) return true;
    const articleFingerprint = stableHash(normalizeText(article.full_text || "").slice(0, 500));
    return articleFingerprint === fingerprint;
  });

  return {
    duplicate,
    fingerprint
  };
}
