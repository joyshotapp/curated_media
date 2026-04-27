import test from "node:test";
import assert from "node:assert/strict";

import { runMultiSourceIngest } from "./multiSourcePipeline.js";
import { assertAllowedSource } from "./sourceRegistry.js";
import { extractMainContentFromHtml } from "./pipelineUtils.js";

test("source whitelist blocks unknown web host", () => {
  const result = assertAllowedSource("web", "https://unknown.example.com/post");
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "host_not_in_whitelist");
});

test("youtube ingest returns quality gate and topics", async () => {
  const enriched = await runMultiSourceIngest({
    sourceType: "youtube",
    url: "https://youtube.com/watch?v=abc",
    transcript: "2026年半導體投資成長12%。供應鏈仍然吃緊。政府政策仍在調整。"
  });

  assert.equal(enriched.language, "zh");
  assert.ok(Array.isArray(enriched.topics));
  assert.ok(enriched.t04_cleaning.quality_gate);
  assert.ok(enriched.performance.duration_ms >= 0);
});

test("duplicate ingest is detected by content fingerprint", async () => {
  const existingArticles = [
    {
      id: "a1",
      url: "https://example.com/existing",
      full_text: "AI資料中心需求提高 供應鏈風險上升"
    }
  ];

  const enriched = await runMultiSourceIngest({
    sourceType: "podcast",
    url: "https://podcast.example/ep3",
    transcript: "AI資料中心需求提高。供應鏈風險上升。",
    existingArticles
  });

  assert.equal(enriched.duplicate_of, "a1");
  assert.equal(enriched.quality.duplicate_hint, true);
});

test("html extraction prefers article content over boilerplate", () => {
  const html = `
    <html>
      <head><title>測試文章</title></head>
      <body>
        <nav>Subscribe now</nav>
        <article>
          <p>第一段主文描述半導體設備投資與供應鏈變化，包含足夠內容長度。</p>
          <p>第二段主文補充資料中心需求與 AI 伺服器出貨情況，排除頁腳噪音。</p>
        </article>
        <footer>All rights reserved</footer>
      </body>
    </html>
  `;

  const extracted = extractMainContentFromHtml(html);
  assert.equal(extracted.title, "測試文章");
  assert.equal(extracted.paragraphCount, 2);
  assert.match(extracted.cleanedText, /半導體設備投資/);
  assert.doesNotMatch(extracted.cleanedText, /Subscribe now/);
});

test("audio quality gate flags repetitive low density transcript", async () => {
  const enriched = await runMultiSourceIngest({
    sourceType: "youtube",
    url: "https://youtube.com/watch?v=repetitive",
    transcript: "AI。AI。AI。AI。"
  });

  assert.equal(enriched.status, "needs_review");
  assert.ok(enriched.t04_cleaning.quality_gate.reasons.includes("low_information_density"));
});
