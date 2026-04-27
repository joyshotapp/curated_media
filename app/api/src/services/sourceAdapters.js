import {
  chunkSentences,
  dedupeSequentialSentences,
  extractMainContentFromHtml,
  extractOgImage,
  parseRssItems,
  stripHtmlToText,
  summarizeChunk,
  tokenizeSentences
} from "./pipelineUtils.js";

async function safeFetchText(url, { timeoutMs = 8000, retries = 2 } = {}) {
  let lastError;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const resp = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!resp.ok) throw new Error(`fetch_failed_${resp.status}`);
      const body = await resp.text();
      return {
        body,
        attempts: attempt + 1
      };
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      if (attempt === retries) break;
    }
  }

  throw lastError;
}

export async function ingestWebSource({ url }) {
  const { body, attempts } = await safeFetchText(url);
  const isRssLike = /<rss|<feed|<item>/i.test(body);

  if (isRssLike) {
    const items = parseRssItems(body);
    if (!items.length) {
      return {
        source_type: "web",
        source_url: url,
        title: "RSS 無有效項目",
        raw_text: body,
        cleaned_text: "",
        rss_items: [],
        fetch_attempts: attempts
      };
    }

    // ── 取第一篇（最新）文章作為主要內容 ──────────────────────────────
    // 不再把整個 feed 拼成一篇，避免主題混雜且來源 URL 錯誤。
    const primary = items[0];
    const primaryText = stripHtmlToText(primary.description || primary.title);

    // 用第一篇的 <link> 作為文章真實 URL，讓編輯點進去能看到原文
    const articleUrl = primary.link || url;

    // 圖片：enclosure > RSS body OG image
    const heroImageUrl = primary.thumbnail || extractOgImage(body) || null;

    // 如果 description 夠豐富，只用第一篇；否則補上第 2-3 篇摘要提供背景
    const hasRichContent = primaryText.length > 300;
    const contextText = hasRichContent
      ? primaryText
      : items.slice(0, 3).map((x) => `${x.title}: ${stripHtmlToText(x.description || "")}`).join("\n\n");

    return {
      source_type: "web",
      source_url: articleUrl,          // ← 真實文章 URL，不再是 feed URL
      rss_feed_url: url,               // 保留 feed URL 供 debug 使用
      title: primary.title || "RSS 擷取文章",
      raw_text: primary.description || body,
      cleaned_text: contextText,
      rss_items: items,
      hero_image_url: heroImageUrl,
      fetch_attempts: attempts
    };
  }

  const extracted = extractMainContentFromHtml(body);
  const ogImage = extractOgImage(body);
  return {
    source_type: "web",
    source_url: url,
    title: extracted.title || "WEB 擷取內容",
    raw_text: body,
    cleaned_text: extracted.cleanedText || stripHtmlToText(body),
    hero_image_url: ogImage,
    fetch_attempts: attempts,
    web_metrics: {
      paragraph_count: extracted.paragraphCount,
      extraction_mode: extracted.extractionMode
    }
  };
}

export async function ingestYouTubeSource({ url, transcript }) {
  // local mode: transcript can be passed directly.
  const cleaned = (transcript || "").trim();
  const sentences = dedupeSequentialSentences(tokenizeSentences(cleaned));
  const segments = sentences.map((s, i) => ({
    at_seconds: i * 12,
    text: s
  }));
  const summary_blocks = chunkSentences(sentences, 5).map((group, i) => ({
    block_index: i,
    summary: summarizeChunk(group),
    at_seconds: i * 60
  }));
  return {
    source_type: "youtube",
    source_url: url,
    title: "YouTube 轉錄內容",
    raw_text: cleaned,
    cleaned_text: sentences.join("。"),
    segments,
    summary_blocks,
    audio_metrics: {
      segment_count: segments.length,
      summary_block_count: summary_blocks.length
    }
  };
}

export async function ingestPodcastSource({ url, transcript }) {
  // local mode: transcript is treated as ASR output.
  const asrText = (transcript || "").replace(/\s+/g, " ").trim();
  const sentences = dedupeSequentialSentences(tokenizeSentences(asrText));
  const segments = sentences.map((s, i) => ({
    speaker: i % 2 === 0 ? "host" : "guest",
    at_seconds: i * 15,
    text: s
  }));
  const summary_blocks = chunkSentences(sentences, 6).map((group, i) => ({
    block_index: i,
    summary: summarizeChunk(group),
    at_seconds: i * 90
  }));
  return {
    source_type: "podcast",
    source_url: url,
    title: "Podcast 轉錄內容",
    raw_text: asrText,
    cleaned_text: sentences.join("。"),
    segments,
    summary_blocks,
    audio_metrics: {
      segment_count: segments.length,
      summary_block_count: summary_blocks.length
    }
  };
}
