/**
 * 生成 6 份 AI 主題電子報
 * 執行方式：node scripts/generate-newsletters.mjs
 * （從 Curated_media 根目錄執行）
 */

const API = 'http://127.0.0.1:8787';
const ADMIN_KEY = '%U=snBfI)g;DQ5Iw%SE7k*=^f(X{\\ecy';
const USER_ID = '8888033b-06dc-48e5-bdac-692e1fd62a0f';

const headers = {
  'Content-Type': 'application/json',
  'X-Admin-Key': ADMIN_KEY,
};

const NEWSLETTERS = [
  {
    subject: '本週 AI 策略簡報：公眾疲乏與 OpenAI 亞洲盲點',
    article_ids: [
      'b53b15a7-d656-4020-b6b4-1fecaa0ea7d9',
      '215d69e4-f3d1-4b7b-a573-20d5e72e7bee',
    ],
  },
  {
    subject: '企業 AI 導入加速：NEC-Anthropic 結盟深析',
    article_ids: ['9f22d7c1-4d89-45f7-a441-b26106680cc7'],
  },
  {
    subject: 'AI 組織管理觀察：SoftBank 戰略轉型 Arm 執行長任命',
    article_ids: ['fa5dd93c-bda8-4674-879d-132ea5523827'],
  },
  {
    subject: 'AI 投資市場週報：SK Hynix 暴增與資料中心爭奪',
    article_ids: [
      '3997d0ad-26fa-4d0f-88da-9cdce2bfd41a',
      '9cf01d8a-1dc5-4cca-a021-9e869b348ea6',
    ],
  },
  {
    subject: '技術突破特輯：DeepSeek V4 成本方程式',
    article_ids: ['5ec9b743-a9d4-4617-a13d-41d149004849'],
  },
  {
    subject: 'Curated Media 週刊：五大 AI 主題交叉觀察',
    article_ids: [
      'b53b15a7-d656-4020-b6b4-1fecaa0ea7d9',
      '215d69e4-f3d1-4b7b-a573-20d5e72e7bee',
      '9f22d7c1-4d89-45f7-a441-b26106680cc7',
      'fa5dd93c-bda8-4674-879d-132ea5523827',
      '3997d0ad-26fa-4d0f-88da-9cdce2bfd41a',
      '9cf01d8a-1dc5-4cca-a021-9e869b348ea6',
      '5ec9b743-a9d4-4617-a13d-41d149004849',
    ],
  },
];

async function apiPost(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${path} → ${res.status}: ${JSON.stringify(json)}`);
  return json;
}

async function generateOne(nl, index) {
  console.log(`\n[${index + 1}/6] 開始：${nl.subject}`);

  // Step 1: 建立 proposal
  console.log('  → 建立 proposal...');
  const p1 = await apiPost('/api/proposals', {
    user_id: USER_ID,
    article_ids: nl.article_ids,
  });
  const proposalId = p1.proposal.id;
  console.log(`  ✓ proposal: ${proposalId}`);

  // Step 2: 審核通過 proposal
  console.log('  → 審核通過...');
  await apiPost(`/api/proposals/${proposalId}/approve`, {
    status: 'approved',
    approved_by: 'editor',
  });
  console.log('  ✓ 已核准');

  // Step 3: 生成電子報
  console.log('  → 生成電子報 (AI 撰寫中，請稍候)...');
  const p3 = await apiPost('/api/newsletters/generate', {
    proposal_id: proposalId,
  });
  const nlId = p3.newsletter.id;
  console.log(`  ✓ 電子報 ID: ${nlId}`);

  // Step 4: 更新 subject（AI 生成的 subject 替換為我們設定的）
  const updateRes = await fetch(`${API}/api/newsletters/${nlId}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ subject: nl.subject }),
    signal: AbortSignal.timeout(10_000),
  });
  if (updateRes.ok) {
    console.log(`  ✓ subject 更新為：${nl.subject}`);
  } else {
    // 若無 PATCH endpoint，用 DB 直接更新（稍後確認）
    console.log(`  ⚠ PATCH 不支援 (${updateRes.status})，subject 將保留 AI 設定`);
  }

  return { id: nlId, subject: nl.subject };
}

async function main() {
  console.log('=== 開始生成 6 份電子報 ===\n');
  const results = [];

  for (let i = 0; i < NEWSLETTERS.length; i++) {
    try {
      const result = await generateOne(NEWSLETTERS[i], i);
      results.push({ ok: true, ...result });
    } catch (err) {
      console.error(`  ✗ 失敗: ${err.message}`);
      results.push({ ok: false, subject: NEWSLETTERS[i].subject, error: err.message });
    }
  }

  console.log('\n=== 完成 ===');
  console.log('結果摘要:');
  results.forEach((r, i) => {
    const status = r.ok ? '✅' : '❌';
    console.log(`  ${status} [${i + 1}] ${r.subject}`);
    if (r.id) console.log(`       ID: ${r.id}`);
    if (r.error) console.log(`       錯誤: ${r.error}`);
  });
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
