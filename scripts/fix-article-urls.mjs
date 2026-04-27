/**
 * 修正資料庫中文章的 source_url：
 * 把 RSS feed URL 換成文章本身的真實 URL（RSS item 的 <link>）
 */

const API_BASE = "http://localhost:8787";

async function fetchWithFollowRedirects(url, maxRedirects = 5) {
  let currentUrl = url;
  for (let i = 0; i < maxRedirects; i++) {
    const resp = await fetch(currentUrl, {
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; CuratedMedia/1.0)" }
    });
    if (resp.ok) return resp.text();
    if (resp.status >= 300 && resp.status < 400) {
      const loc = resp.headers.get("location");
      if (!loc) break;
      currentUrl = loc;
    } else {
      throw new Error(`HTTP ${resp.status} for ${currentUrl}`);
    }
  }
  throw new Error(`Too many redirects for ${url}`);
}

function extractFirstItemLink(xml) {
  // <link>URL</link> inside <item> or <entry>
  const itemMatch = xml.match(/<item[\s>][\s\S]*?<\/item>/i);
  if (itemMatch) {
    const linkMatch = itemMatch[0].match(/<link>([^<]+)<\/link>/i)
      || itemMatch[0].match(/<link[^>]+href=["']([^"']+)["']/i);
    if (linkMatch) return linkMatch[1].trim();
  }
  // Atom feed
  const entryMatch = xml.match(/<entry[\s>][\s\S]*?<\/entry>/i);
  if (entryMatch) {
    const linkMatch = entryMatch[0].match(/<link[^>]+href=["']([^"']+)["']/i);
    if (linkMatch) return linkMatch[1].trim();
  }
  return null;
}

async function getArticles() {
  const r = await fetch(`${API_BASE}/api/articles?admin=true&limit=100`);
  const data = await r.json();
  return data.items || [];
}

async function patchArticle(id, fields) {
  const r = await fetch(`${API_BASE}/api/articles/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields)
  });
  return r.json();
}

const RSS_PATTERN = /\/feed|\.rss|\.xml|\/rss/i;

(async () => {
  const articles = await getArticles();
  const toFix = articles.filter(a => a.url && RSS_PATTERN.test(a.url));
  
  console.log(`共 ${articles.length} 篇文章，其中 ${toFix.length} 篇需要修正 URL`);

  for (const article of toFix) {
    const feedUrl = article.url;
    console.log(`\n[${article.id.slice(0, 8)}] 來源 feed: ${feedUrl}`);
    
    try {
      const xml = await fetchWithFollowRedirects(feedUrl);
      const articleLink = extractFirstItemLink(xml);
      
      if (!articleLink) {
        console.log(`  ⚠️  無法從 feed 提取文章連結`);
        continue;
      }
      
      console.log(`  → 真實文章 URL: ${articleLink}`);
      const result = await patchArticle(article.id, { url: articleLink });
      console.log(`  ✅ 已更新: ${JSON.stringify(result)}`);
    } catch (err) {
      console.log(`  ❌ 失敗: ${err.message}`);
    }
  }

  console.log("\n✅ 修正完畢");
})();
