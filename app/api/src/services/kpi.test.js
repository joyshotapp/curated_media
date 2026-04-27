import test from "node:test";
import assert from "node:assert/strict";

import { computeKpis } from "./kpi.js";

test("kpi sent count excludes open and click events", () => {
  const kpi = computeKpis({
    deliveryLogs: [
      { status: "sent", event: "sent" },
      { status: "sent", event: "sent" },
      { status: "event", event: "open" },
      { status: "event", event: "click" }
    ],
    behaviors: [{ action: "save" }]
  });

  assert.equal(kpi.sent_count, 2);
  assert.equal(kpi.open_rate, 50);
  assert.equal(kpi.click_rate, 50);
  assert.equal(kpi.save_count, 1);
});
