import test from "node:test";
import assert from "node:assert/strict";

import { getArticleApprovalFailure, getNewsletterSendFailure } from "./workflowGuards.js";

test("article approval requires a full pass", () => {
  assert.deepEqual(getArticleApprovalFailure(null), {
    error: "fact_check_required",
    message: "文章尚未執行事實核查，無法核准。",
    issues: []
  });

  const warning = getArticleApprovalFailure({ status: "warning", issues: ["missing source"] });
  assert.equal(warning.error, "fact_check_pass_required");
  assert.deepEqual(warning.issues, ["missing source"]);

  assert.equal(getArticleApprovalFailure({ status: "pass", issues: [] }), null);
});

test("newsletter send gate blocks failed review or failed manual check", () => {
  assert.deepEqual(getNewsletterSendFailure({ review_result: { gate_result: "fail" } }), {
    error: "review_pass_required"
  });

  assert.deepEqual(
    getNewsletterSendFailure({
      review_result: { gate_result: "pass" },
      manual_check: { all_passed: false }
    }),
    { error: "manual_check_failed" }
  );

  assert.equal(
    getNewsletterSendFailure({
      review_result: { gate_result: "pass" },
      manual_check: { all_passed: true }
    }),
    null
  );
});
