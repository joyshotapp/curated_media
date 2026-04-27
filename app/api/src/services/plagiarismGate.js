// T16A — Plagiarism / excessive similarity gate
// 6-gram Jaccard-style similarity check between generated text and source corpus.
// Threshold ≥ 0.35 → fail.

function ngrams(text, n = 6) {
  const tokens = text.replace(/\s+/g, " ").trim().split(" ");
  const grams = new Set();
  for (let i = 0; i <= tokens.length - n; i += 1) {
    grams.add(tokens.slice(i, i + n).join(" "));
  }
  return grams;
}

function similarity(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const g of a) {
    if (b.has(g)) inter += 1;
  }
  return inter / Math.min(a.size, b.size);
}

export function runPlagiarismGate(generatedText, sourceText, threshold = 0.35) {
  const g = ngrams(generatedText);
  const s = ngrams(sourceText);
  const score = similarity(g, s);
  return {
    plagiarism_risk_score: Math.round(score * 100),
    gate_result: score >= threshold ? "fail" : "pass"
  };
}
