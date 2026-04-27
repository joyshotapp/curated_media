import test from "node:test";
import assert from "node:assert/strict";

import { rankArticlesForUser } from "./recommendation.js";

test("recommendation ranking includes reason and sorts by topic match", () => {
  const articles = [
    {
      id: "a1",
      title: "半導體擴產",
      topics: ["半導體", "供應鏈"],
      importance_score: 8,
      trust_level: "high",
      trust_score: 3,
      status: "ready"
    },
    {
      id: "a2",
      title: "一般市場消息",
      topics: ["市場"],
      importance_score: 8,
      trust_level: "medium",
      trust_score: 2,
      status: "needs_review"
    }
  ];
  const user = { interests: ["半導體", "AI"] };

  const ranked = rankArticlesForUser(articles, user);
  assert.equal(ranked[0].id, "a1");
  assert.match(ranked[0].recommendation_reason, /符合你的關注主題/);
  assert.match(ranked[0].recommendation_reason, /來源可信度高/);
});
