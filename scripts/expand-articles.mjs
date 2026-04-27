/**
 * 重寫字數不足的 2 篇文章
 * 執行：node scripts/expand-articles.mjs
 */
const API = 'http://127.0.0.1:8787';
const ADMIN_KEY = '%U=snBfI)g;DQ5Iw%SE7k*=^f(X{\\ecy';

const headers = {
  'Content-Type': 'application/json',
  'X-Admin-Key': ADMIN_KEY,
};

const ARTICLES = [
  {
    id: '215d69e4-f3d1-4b7b-a573-20d5e72e7bee',
    title: 'AI藍圖的亞洲盲點',
    editor_style: 'economist',
    current_chars: 1449,
    target: '2000+',
  },
  {
    id: 'b53b15a7-d656-4020-b6b4-1fecaa0ea7d9',
    title: '無感時代',
    editor_style: 'economist',
    current_chars: 2536,
    target: '3000+',
  },
];

async function rewrite(article) {
  console.log(`\n[${article.title}] 目前 ${article.current_chars} 字 → 目標 ${article.target}`);
  console.log('  → 重新 write-draft (AI 撰寫中)...');

  const res = await fetch(`${API}/api/articles/${article.id}/write-draft`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ editor_style: article.editor_style }),
    signal: AbortSignal.timeout(180_000),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${res.status}: ${JSON.stringify(json)}`);

  const chars = (json.article?.full_text || '').length;
  console.log(`  ✓ 完成！新字數: ${chars} 字 (review_status: ${json.review_status})`);

  // 重新 approve + publish（保持 published 狀態）
  console.log('  → re-approve...');
  const r2 = await fetch(`${API}/api/articles/${article.id}/approve`, {
    method: 'POST', headers,
    body: JSON.stringify({}),
    signal: AbortSignal.timeout(30_000),
  });
  const j2 = await r2.json();
  console.log(`  ✓ approve: ${j2.ok ? 'OK' : JSON.stringify(j2)}`);

  console.log('  → re-publish...');
  const r3 = await fetch(`${API}/api/articles/${article.id}/publish`, {
    method: 'POST', headers,
    body: JSON.stringify({}),
    signal: AbortSignal.timeout(30_000),
  });
  const j3 = await r3.json();
  console.log(`  ✓ publish: ${j3.ok ? 'OK' : JSON.stringify(j3)}`);

  return { id: article.id, title: article.title, chars, ok: true };
}

async function main() {
  console.log('=== 補齊字數不足文章 ===');
  for (const a of ARTICLES) {
    try {
      await rewrite(a);
    } catch (err) {
      console.error(`  ✗ 失敗: ${err.message}`);
    }
  }
  console.log('\n=== 完成 ===');
}

main().catch(err => { console.error(err); process.exit(1); });
