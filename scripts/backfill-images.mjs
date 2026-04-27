/**
 * backfill-images.mjs
 * 從文章的原始 URL 抓 OG image，回填 hero_image_url。
 * 用法：node scripts/backfill-images.mjs
 */

const API = 'http://localhost:8787'

function extractOgImage(html = '') {
  const patterns = [
    /property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
    /rel=["']image_src["'][^>]+href=["']([^"']+)["']/i,
    /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
  ]
  for (const p of patterns) {
    const m = html.match(p)
    if (m?.[1]?.startsWith('http')) return m[1]
  }
  return null
}

async function fetchOgImage(url) {
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CuratedMediaBot/1.0)' },
      signal: AbortSignal.timeout(10000),
      redirect: 'follow',
    })
    if (!r.ok) return null
    const html = await r.text()
    return extractOgImage(html)
  } catch {
    return null
  }
}

async function main() {
  // 抓所有沒有圖片的文章
  const res = await fetch(`${API}/api/articles?limit=200`)
  const data = await res.json()
  const articles = (data.items || data).filter(a => !a.hero_image_url && (a.url || a.source_url))

  console.log(`找到 ${articles.length} 篇文章缺少圖片`)

  let success = 0, failed = 0

  for (const article of articles) {
    const sourceUrl = article.url || article.source_url
    process.stdout.write(`  ${article.id.slice(0,8)} ${(article.title||'').slice(0,40)}… `)

    const imgUrl = await fetchOgImage(sourceUrl)
    if (!imgUrl) {
      console.log('無圖')
      failed++
      continue
    }

    // PATCH 寫回
    const patch = await fetch(`${API}/api/articles/${article.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hero_image_url: imgUrl }),
    })
    if (patch.ok) {
      console.log('✓ ' + imgUrl.slice(0, 60))
      success++
    } else {
      const err = await patch.text()
      console.log('PATCH 失敗:', err.slice(0,80))
      failed++
    }

    // 禮貌間隔
    await new Promise(r => setTimeout(r, 500))
  }

  console.log(`\n完成：成功 ${success}，失敗/無圖 ${failed}`)
}

main().catch(e => { console.error(e); process.exit(1) })
