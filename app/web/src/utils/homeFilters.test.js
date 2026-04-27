import test from "node:test";
import assert from "node:assert/strict";

import { matchesHomeSearch, normalizeHomeFilters } from "./homeFilters.js";

test("normalizeHomeFilters falls back for invalid topic region and disabled type", () => {
  const settings = {
    topic_whitelist: ["AI 策略與治理", "企業 AI 導入"],
    content_types: [
      { id: "case_study", label: "導入案例", enabled: true, sort_order: 1 },
      { id: "policy_analysis", label: "政策解讀", enabled: false, sort_order: 2 }
    ]
  };

  assert.deepEqual(
    normalizeHomeFilters({
      topic: "不存在",
      region: "火星",
      type: "policy_analysis",
      settings
    }),
    { topic: "全部", region: "全球", type: "all" }
  );

  assert.deepEqual(
    normalizeHomeFilters({
      topic: "AI 策略與治理",
      region: "北美",
      type: "case_study",
      settings
    }),
    { topic: "AI 策略與治理", region: "北美", type: "case_study" }
  );
});

test("matchesHomeSearch searches across title summary and full text", () => {
  const article = {
    title: "AI 供應鏈週報",
    summary: "整理最新晶片與模型進展",
    full_text: "本文分析台灣與新加坡的企業導入節奏。"
  };

  assert.equal(matchesHomeSearch(article, "供應鏈"), true);
  assert.equal(matchesHomeSearch(article, "新加坡"), true);
  assert.equal(matchesHomeSearch(article, "不存在"), false);
});
