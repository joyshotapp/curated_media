import test from "node:test";
import assert from "node:assert/strict";

import { toNewsletterPatch, toNewsletterRow } from "./newsletterPersistence.js";

test("toNewsletterRow preserves persisted workflow fields", () => {
  const row = toNewsletterRow(
    {
      id: "nl-1",
      user_id: "user-1",
      proposal_id: "proposal-1",
      subject: "Weekly briefing",
      content: "Hello",
      generated_by: "llm",
      status: "review_passed",
      review_result: { gate_result: "pass" },
      manual_check: { all_passed: true },
      generated_at: "2026-01-01T00:00:00.000Z"
    },
    "2026-01-02T00:00:00.000Z"
  );

  assert.equal(row.proposal_id, "proposal-1");
  assert.equal(row.status, "review_passed");
  assert.deepEqual(row.review_result, { gate_result: "pass" });
  assert.deepEqual(row.manual_check, { all_passed: true });
  assert.equal(row.updated_at, "2026-01-01T00:00:00.000Z");
});

test("toNewsletterPatch omits undefined but keeps explicit workflow changes", () => {
  const patch = toNewsletterPatch(
    {
      status: "sent",
      sent_at: "2026-01-03T00:00:00.000Z",
      review_result: { gate_result: "pass" },
      manual_check: null
    },
    "2026-01-04T00:00:00.000Z"
  );

  assert.equal(patch.status, "sent");
  assert.equal(patch.sent_at, "2026-01-03T00:00:00.000Z");
  assert.deepEqual(patch.review_result, { gate_result: "pass" });
  assert.equal(patch.manual_check, null);
  assert.equal(patch.updated_at, "2026-01-04T00:00:00.000Z");
  assert.equal("proposal_id" in patch, false);
});
