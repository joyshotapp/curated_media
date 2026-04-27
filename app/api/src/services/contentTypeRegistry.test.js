import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_CONTENT_TYPES,
  getEnabledContentTypes,
  normalizeContentTypes,
  resolveContentTypeMeta
} from "./contentTypeRegistry.js";

test("normalizeContentTypes keeps defaults and appends custom types", () => {
  const normalized = normalizeContentTypes([
    {
      id: "policy_analysis",
      label: "政策解析",
      short_label: "政策",
      min_words: 2100,
      max_words: 3200,
      enabled: true
    },
    {
      id: "ceo_briefing",
      label: "CEO Briefing",
      short_label: "CEO",
      min_words: 1200,
      max_words: 1600,
      description: "高階主管快讀"
    }
  ]);

  assert.ok(normalized.some((item) => item.id === "policy_analysis" && item.label === "政策解析"));
  assert.ok(normalized.some((item) => item.id === "ceo_briefing"));
  assert.ok(normalized.some((item) => item.id === "case_study"));
});

test("resolveContentTypeMeta falls back to known defaults and enabled list", () => {
  const enabled = getEnabledContentTypes(DEFAULT_CONTENT_TYPES.map((item) => ({
    ...item,
    enabled: item.id !== "interview"
  })));

  assert.equal(resolveContentTypeMeta("case_study", enabled)?.label, "導入案例");
  assert.equal(enabled.some((item) => item.id === "interview"), false);
});
