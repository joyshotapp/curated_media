import test from "node:test";
import assert from "node:assert/strict";

import { buildOpenAIRequestBody } from "./llmProvider.js";

test("OpenAI request body uses max_completion_tokens for gpt-5 models", () => {
  const body = buildOpenAIRequestBody("gpt-5-mini", [{ role: "user", content: "hello" }], {
    jsonMode: true,
    maxTokens: 321
  });

  assert.equal(body.max_completion_tokens, 321);
  assert.equal("max_tokens" in body, false);
  assert.deepEqual(body.response_format, { type: "json_object" });
});

test("OpenAI request body keeps max_tokens for legacy chat models", () => {
  const body = buildOpenAIRequestBody("gpt-4o-mini", [{ role: "user", content: "hello" }], {
    jsonMode: false,
    maxTokens: 123
  });

  assert.equal(body.max_tokens, 123);
  assert.equal("max_completion_tokens" in body, false);
  assert.equal("response_format" in body, false);
});
