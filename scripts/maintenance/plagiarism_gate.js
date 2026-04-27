import { readFileSync } from "fs";
import { fileURLToPath } from "url";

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

function runPlagiarismGate(generatedText, sourceText, threshold = 0.35) {
  const g = ngrams(generatedText);
  const s = ngrams(sourceText);
  const score = similarity(g, s);
  return {
    plagiarism_risk_score: Math.round(score * 100),
    gate_result: score >= threshold ? "fail" : "pass"
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const generated = readFileSync(process.argv[2], "utf8");
  const source = readFileSync(process.argv[3], "utf8");
  const threshold = Number(process.argv[4] || "0.35");
  const result = runPlagiarismGate(generated, source, threshold);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.gate_result === "pass" ? 0 : 3);
}

export { runPlagiarismGate };
