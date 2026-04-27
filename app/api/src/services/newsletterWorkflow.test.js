import test from "node:test";
import assert from "node:assert/strict";

import {
  allChecksPassed,
  buildManualChecklist,
  createNewsletterDraft,
  createProposal,
  reviewNewsletter
} from "./newsletterWorkflow.js";

test("proposal includes article claims and risk level", async () => {
  const payload = await createProposal({
    user: { id: "u1" },
    selectedArticles: [
      {
        id: "a1",
        title: "半導體擴產",
        url: "https://example.com/a1",
        summary: "設備投資增加 12%",
        full_text: "2026 年設備投資增加 12%",
        status: "ready"
      }
    ]
  });

  assert.equal(payload.claims.length, 1);
  assert.equal(payload.overall_risk_level, "low");
});

test("newsletter draft generates long content with sources", async () => {
  const draft = await createNewsletterDraft({
    user: { id: "u1", profession: "營運經理", interests: ["半導體"], industry: "製造業" },
    selectedArticles: [
      {
        id: "a1",
        title: "半導體擴產",
        url: "https://example.com/a1",
        summary: "設備投資增加 12%",
        full_text: "這對供應鏈與採購節奏有直接影響。",
        topics: ["半導體"]
      }
    ],
    proposalId: "p1"
  });

  assert.match(draft.content, /來源：/);
  assert.ok(draft.content.length >= 850);
});

test("review newsletter fails when citations are missing", async () => {
  const review = await reviewNewsletter({
    content: "這是一篇沒有來源網址的文章，提到 12% 的投資成長。",
    selectedArticles: [
      { summary: "投資成長 12%", full_text: "2026 年成長 12%", url: "https://example.com/a1" }
    ]
  });

  assert.equal(review.gate_result, "fail");
  assert.equal(review.citation_missing_count, 1);
});

test("manual checklist passes only when all flags are true", () => {
  assert.equal(allChecksPassed(buildManualChecklist({ gate_result: "pass" })), false);
  assert.equal(buildManualChecklist({ gate_result: "fail" }).review_flags_closed, false);
  assert.equal(allChecksPassed(buildManualChecklist({ gate_result: "pass" }, {
    numbers_checked: true,
    quotes_checked: true,
    dates_checked: true,
    urls_checked: true,
    review_flags_closed: true
  })), true);
  assert.equal(allChecksPassed({ numbers_checked: true, quotes_checked: false }), false);
});
