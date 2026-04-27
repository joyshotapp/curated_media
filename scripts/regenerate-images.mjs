/**
 * regenerate-images.mjs
 * 對所有文章呼叫 Gemini 重新生成 hero image（取代版權圖片）
 * Usage: node scripts/regenerate-images.mjs
 */

const API = "http://127.0.0.1:8787";
const KEY = process.env.ADMIN_KEY || "%U=snBfI)g;DQ5Iw%SE7k*=^f(X{\\ecy";
const HEADERS = { "Content-Type": "application/json", "X-Admin-Key": KEY };
const DELAY_MS = 3000; // Gemini image API 有速率限制，每篇間隔 3 秒

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function main() {
  const listRes = await fetch(`${API}/api/articles`, { headers: HEADERS });
  const { items } = await listRes.json();
  if (!items?.length) { console.log("No articles found"); return; }

  console.log(`Found ${items.length} articles. Starting Gemini image generation...`);
  let ok = 0, fail = 0;

  for (const article of items) {
    try {
      const res = await fetch(`${API}/api/articles/${article.id}/generate-image?force=true`, {
        method: "POST",
        headers: HEADERS,
      });
      const data = await res.json();
      if (data.hero_image_url) {
        ok++;
        console.log(`✅ [${ok+fail}/${items.length}] ${article.id.slice(0,8)} → ${data.hero_image_url.slice(-40)}`);
      } else {
        fail++;
        console.warn(`⚠️  [${ok+fail}/${items.length}] ${article.id.slice(0,8)} ${article.title?.slice(0,30)} — ${data.error || "no url returned"}`);
      }
    } catch (e) {
      fail++;
      console.error(`❌ [${ok+fail}/${items.length}] ${article.id.slice(0,8)} — ${e.message}`);
    }
    if (ok + fail < items.length) await sleep(DELAY_MS);
  }

  console.log(`\nDone: ${ok} generated, ${fail} failed`);
}

main().catch(console.error);
