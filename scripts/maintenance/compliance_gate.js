const fs = require("fs");

function splitSentences(text) {
  return text
    .split(/[。.!?]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function containsNumber(sentence) {
  return /\d/.test(sentence);
}

function hasSourceUrl(sentence) {
  return /(http|https):\/\/[^\s]+/.test(sentence);
}

function runComplianceGate(articleText) {
  const sentences = splitSentences(articleText);
  let unsupportedClaims = 0;

  for (const s of sentences) {
    if (containsNumber(s) && !hasSourceUrl(s)) {
      unsupportedClaims += 1;
    }
  }

  return {
    gate_result: unsupportedClaims === 0 ? "pass" : "fail",
    unsupported_claims_count: unsupportedClaims
  };
}

if (process.argv[1] && process.argv[1].includes("compliance_gate.js")) {
  const inputPath = process.argv[2];
  const text = fs.readFileSync(inputPath, "utf8");
  const result = runComplianceGate(text);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.gate_result === "pass" ? 0 : 2);
}

module.exports = { runComplianceGate };
