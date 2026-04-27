/**
 * add-missing-articles.mjs
 * 補齊 3 篇缺失風格文章：
 *   FT式 #2     - Amazon-Anthropic $25B deal
 *   彭博式 #2   - Nvidia VP warns AI race
 *   林洧楨式 #2 - DeepSeek V4 / Nikkei
 * 用法: node scripts/add-missing-articles.mjs
 */

const API = "http://127.0.0.1:8787";
const ADMIN_KEY = process.env.ADMIN_API_KEY || "%U=snBfI)g;DQ5Iw%SE7k*=^f(X{\\ecy";

const headers = {
  "Content-Type": "application/json",
  "X-Admin-Key": ADMIN_KEY
};

const ARTICLES = [
  {
    url: "https://asia.nikkei.com/business/technology/artificial-intelligence/amazon-to-invest-up-to-25bn-in-anthropic-as-part-of-100bn-cloud-deal",
    sourceType: "web",
    editorStyle: "FT式",
    topic: "企業 AI 導入",
    label: "Amazon 砸 250 億投資 Anthropic（FT式）"
  },
  {
    url: "https://asia.nikkei.com/business/technology/artificial-intelligence/nvidia-not-competing-with-clients-on-ai-models-vice-president",
    sourceType: "web",
    editorStyle: "彭博式",
    topic: "AI 人才與組織",
    label: "Nvidia VP：不與客戶競爭 AI 模型（彭博式）"
  },
  {
    url: "https://asia.nikkei.com/business/technology/artificial-intelligence/china-s-deepseek-unveils-v4-ai-model-in-fresh-challenge-to-us-rivals",
    sourceType: "web",
    editorStyle: "林洧楨式",
    topic: "AI 技術突破",
    label: "DeepSeek V4 問世：挑戰美國競爭對手（林洧楨式）"
  }
];

async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${method} ${path} → ${res.status}: ${text}`);
  }
  return res.json();
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function log(msg) {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${msg}`);
}

async function ingestAndPublish(plan, i, total) {
  log(`[${i}/${total}] ${plan.label}`);
  let articleId = null;

  // Step 1: Ingest
  try {
    log(`  → Ingest: ${plan.url}`);
    const r = await api("POST", "/api/pipeline/ingest", {
      sourceType: plan.sourceType,
      url: plan.url
    });
    if (!r.ok) throw new Error(JSON.stringify(r));
    articleId = r.job?.result?.article_id;
    if (!articleId) throw new Error("未回傳 article_id");
    if (r.job?.result?.duplicate_of) {
      log(`  ⚠ 重複文章，使用既有 ID: ${articleId}`);
    } else {
      log(`  ✓ Ingest 完成: ${articleId}`);
    }
  } catch (e) {
    log(`  ✗ Ingest 失敗: ${e.message}`);
    return null;
  }

  await sleep(2000);

  // Step 2: Write draft
  try {
    log(`  → write-draft (風格: ${plan.editorStyle}，AI 撰寫中)`);
    const r = await api("POST", `/api/articles/${articleId}/write-draft`, {
      editor_style: plan.editorStyle
    });
    if (!r.ok) throw new Error(JSON.stringify(r));
    log(`  ✓ Draft 完成: ${r.content?.length ?? "??"} 字`);
  } catch (e) {
    log(`  ✗ write-draft 失敗: ${e.message}`);
    return null;
  }

  await sleep(1000);

  // Step 3: Approve
  try {
    await api("POST", `/api/articles/${articleId}/approve`, {
      approved_by: `virtual_editor_${plan.editorStyle}`
    });
    log(`  ✓ Approved`);
  } catch (e) {
    log(`  ⚠ Approve 警告（繼續）: ${e.message}`);
  }

  await sleep(500);

  // Step 4: Publish
  try {
    await api("POST", `/api/articles/${articleId}/publish`, {});
    log(`  ✓ Published: ${articleId}`);
    return articleId;
  } catch (e) {
    log(`  ✗ Publish 失敗: ${e.message}`);
    return null;
  }
}

async function run() {
  log("=== 補齊 3 篇缺失風格文章 ===");

  const results = [];
  for (let i = 0; i < ARTICLES.length; i++) {
    const id = await ingestAndPublish(ARTICLES[i], i + 1, ARTICLES.length);
    results.push({ label: ARTICLES[i].label, id });
    if (i < ARTICLES.length - 1) await sleep(3000);
  }

  log("\n=== 結果摘要 ===");
  for (const r of results) {
    log(`  ${r.id ? "✓" : "✗"} ${r.label} → ${r.id ?? "FAILED"}`);
  }
}

run().catch(e => {
  console.error("Fatal:", e.message);
  process.exit(1);
});
