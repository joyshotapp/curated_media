// Node v22 has native fetch — no import needed

const BASE = 'http://localhost:8787';

async function api(method, path, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const r = await fetch(BASE + path, opts);
  const text = await r.text();
  try { return JSON.parse(text); } catch { return text; }
}

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
async function step(label, fn) {
  process.stdout.write('\n[' + label + '] ');
  try {
    const r = await fn();
    console.log('OK', JSON.stringify(r).slice(0, 120));
    return r;
  } catch(e) {
    console.log('FAIL', e.message);
    throw e;
  }
}

(async () => {
  // Step 1: Ingest
  console.log('=== 文章流程全程測試 ===\n');
  const ingest = await step('1. 抓取', () =>
    api('POST', '/api/pipeline/ingest', { sourceType: 'web', url: 'https://venturebeat.com/category/ai/feed' })
  );
  const articleId = ingest.job?.result?.article_id;
  if (!articleId) { console.error('無法取得 article_id，回傳:', JSON.stringify(ingest).slice(0, 300)); process.exit(1); }
  console.log('  → Article ID:', articleId);
  await sleep(1000);

  // Step 2: Write draft
  await step('2. AI 撰稿', () => api('POST', '/api/articles/' + articleId + '/write-draft'));
  await sleep(2000);

  // Step 3: Fact check
  await step('3. 事實核查', () => api('POST', '/api/articles/' + articleId + '/fact-check'));
  await sleep(1000);

  // Step 4: Approve (to pending_review)
  await step('4. 送審 (pending_review)', () => api('POST', '/api/articles/' + articleId + '/approve'));
  await sleep(500);

  // Step 5: Editorial review (DeepSeek)
  console.log('\n[5. DeepSeek 編輯審查] 啟動 (10-30秒)...');
  const ed = await api('POST', '/api/articles/' + articleId + '/editorial-review');
  console.log('  verdict:', ed.editorial_review?.verdict);
  console.log('  overall_score:', ed.editorial_review?.overall_score);
  console.log('  scores:', JSON.stringify(ed.editorial_review?.scores));
  if (ed.editorial_review?.verdict_reason) console.log('  reason:', ed.editorial_review.verdict_reason);
  await sleep(500);

  // Step 6: Publish (總編輯核准)
  await step('6. 總編輯核准發布', () => api('POST', '/api/articles/' + articleId + '/publish'));

  // Check final state
  const final = await api('GET', '/api/articles/' + articleId);
  console.log('\n=== 最終狀態 ===');
  console.log('  title:', final.title);
  console.log('  status:', final.status);
  console.log('  review_status:', final.review_status);
  console.log('  editorial verdict:', final.editorial_review?.verdict);
  console.log('\n 全程測試完成！');
})();
