#!/usr/bin/env node
/**
 * seed-demo-data.mjs
 *
 * 一鍵將 Admin 後台塞入「貨真價實」的示範資料：
 *   Stage A — 已入庫（純草稿）
 *   Stage B — 已寫稿（等待事實核查）
 *   Stage C — 事實核查完畢（等待核准）
 *   Stage D — 已核准（等待排程發布）
 *   Stage E — 已發布（公開上線）
 *   最後   — 生成電子報草稿
 *
 * 用法：
 *   node scripts/seed-demo-data.mjs
 *   node scripts/seed-demo-data.mjs --api http://localhost:8787
 */

const API_BASE = process.argv.find(a => a.startsWith('--api='))?.split('=')[1]
  || process.argv[process.argv.indexOf('--api') + 1]?.startsWith('http') && process.argv[process.argv.indexOf('--api') + 1]
  || 'http://localhost:8787';

const DELAY_MS = 1500;  // 每個 API 呼叫之間的緩衝（避免 rate limit）

// ─── 真實 AI 新聞 RSS 來源（每個都是知名媒體，LLM 可據此寫出有內容的稿） ──────────
const SOURCES = [
  {
    label: 'MIT Technology Review – AI',
    sourceType: 'web',
    url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed/',
  },
  {
    label: 'VentureBeat – AI',
    sourceType: 'web',
    url: 'https://venturebeat.com/category/ai/feed/',
  },
  {
    label: 'TechCrunch – AI',
    sourceType: 'web',
    url: 'https://techcrunch.com/tag/artificial-intelligence/feed/',
  },
  {
    label: 'The Verge – AI',
    sourceType: 'web',
    url: 'https://www.theverge.com/rss/ai/index.xml',
  },
  {
    label: 'Ars Technica – Technology',
    sourceType: 'web',
    url: 'https://feeds.arstechnica.com/arstechnica/technology-lab',
  },
  {
    label: 'IEEE Spectrum',
    sourceType: 'web',
    url: 'https://spectrum.ieee.org/feeds/feed.rss',
  },
  {
    label: 'Harvard Business Review – Technology',
    sourceType: 'web',
    url: 'https://hbr.org/topic/subject/technology.rss',
  },
  {
    label: 'Wired – Business / AI',
    sourceType: 'web',
    url: 'https://www.wired.com/feed/tag/ai/latest/rss',
  },
];

// ─── 工具函式 ──────────────────────────────────────────────────────────────────

async function apiCall(method, path, body) {
  const url = `${API_BASE}${path}`;
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, data: JSON.parse(text) };
  } catch {
    return { ok: res.ok, status: res.status, data: text };
  }
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function log(emoji, msg) {
  console.log(`${emoji}  ${msg}`);
}

// ─── 各步驟 ────────────────────────────────────────────────────────────────────

async function ingest(source) {
  log('🔍', `擷取中：${source.label}`);
  const r = await apiCall('POST', '/api/pipeline/ingest', {
    sourceType: source.sourceType,
    url: source.url,
  });
  if (!r.ok) {
    log('⚠️', `擷取失敗（${r.status}）：${source.label} — ${JSON.stringify(r.data)}`);
    return null;
  }
  const articleId = r.data?.job?.result?.article_id;
  const isDup = !!r.data?.job?.result?.duplicate_of;
  if (isDup) {
    log('♻️', `重複文章，略過：${source.label}`);
    return null;
  }
  if (!articleId) {
    log('⚠️', `未取得 articleId：${source.label}`);
    return null;
  }
  log('✅', `入庫成功 [${articleId.slice(0, 8)}]：${source.label}`);
  return articleId;
}

async function writeDraft(id) {
  log('✍️', `  寫稿中 [${id.slice(0, 8)}]…`);
  const r = await apiCall('POST', `/api/articles/${id}/write-draft`, {});
  if (!r.ok) {
    log('⚠️', `  寫稿失敗：${JSON.stringify(r.data)}`);
    return false;
  }
  log('📝', `  稿件完成 [${id.slice(0, 8)}]`);
  return true;
}

async function factCheck(id) {
  log('🔬', `  事實核查中 [${id.slice(0, 8)}]…`);
  const r = await apiCall('POST', `/api/articles/${id}/fact-check`, {});
  if (!r.ok) {
    log('⚠️', `  事實核查失敗：${JSON.stringify(r.data)}`);
    return false;
  }
  log('🛡️', `  核查完畢 [${id.slice(0, 8)}]`);
  return true;
}

async function approve(id) {
  log('✔️', `  核准中 [${id.slice(0, 8)}]…`);
  const r = await apiCall('POST', `/api/articles/${id}/approve`, {});
  if (!r.ok) {
    log('⚠️', `  核准失敗：${JSON.stringify(r.data)}`);
    return false;
  }
  log('🎯', `  已核准 [${id.slice(0, 8)}]`);
  return true;
}

async function publish(id) {
  log('🚀', `  發布中 [${id.slice(0, 8)}]…`);
  const r = await apiCall('POST', `/api/articles/${id}/publish`, {});
  if (!r.ok) {
    log('⚠️', `  發布失敗：${JSON.stringify(r.data)}`);
    return false;
  }
  log('🌐', `  已上線 [${id.slice(0, 8)}]`);
  return true;
}

async function generateNewsletter() {
  log('📬', '生成電子報草稿…');
  const r = await apiCall('POST', '/api/newsletters/generate-and-review', {});
  if (!r.ok) {
    log('⚠️', `電子報生成失敗：${JSON.stringify(r.data)}`);
    return;
  }
  log('💌', `電子報已生成，ID: ${r.data?.newsletter?.id || '（unknown）'}`);
}

// ─── 主流程 ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n' + '═'.repeat(60));
  console.log('  Curated Media — 真實資料 Seed 腳本');
  console.log(`  API：${API_BASE}`);
  console.log('═'.repeat(60) + '\n');

  // 健康檢查
  try {
    const h = await apiCall('GET', '/api/articles?admin=true', null);
    if (!h.ok) throw new Error(`HTTP ${h.status}`);
    log('🟢', `API 正常，現有文章 ${h.data?.items?.length ?? '?'} 篇\n`);
  } catch (e) {
    console.error('❌  無法連線到 API，請確認服務已啟動：', e.message);
    process.exit(1);
  }

  // ── Phase 1：逐一擷取所有來源 ─────────────────────────────────────────────
  console.log('── Phase 1  擷取新聞來源 ─────────────────────────────────────');
  const articleIds = [];

  for (const source of SOURCES) {
    const id = await ingest(source);
    if (id) articleIds.push(id);
    await sleep(DELAY_MS);
  }

  console.log(`\n共成功入庫 ${articleIds.length} 篇文章\n`);

  if (articleIds.length === 0) {
    console.error('❌  沒有成功入庫的文章，中止流程。');
    process.exit(1);
  }

  // ── Phase 2：按照工作流推進各文章到不同階段 ──────────────────────────────
  console.log('── Phase 2  推進各文章到不同流水線階段 ───────────────────────\n');

  /*
   * 分配規則（依文章數量彈性分配）：
   *   [0]         → Stage A：保持草稿（剛入庫，尚未寫稿）
   *   [1]         → Stage B：寫稿完成（等事實核查）
   *   [2]         → Stage C：事實核查完畢（等總編核准）
   *   [3]         → Stage D：核准（等排程發布）
   *   [4..end-1]  → Stage E：已發布（公開上線）
   *   最後1篇     → Stage E：發布（至少保留1篇已發布供電子報使用）
   */

  const stages = {
    A: [],  // draft only
    B: [],  // written
    C: [],  // fact-checked
    D: [],  // approved
    E: [],  // published
  };

  /*
   * 彈性分配：確保至少有 1 篇進入 Stage E（已發布），
   * 這樣電子報生成才有文章可用。
   *
   *  ≤3 篇  → 全部發布（確保電子報有內容）
   *  4 篇   → A:0  B:1  C:1  D:1  E:1
   *  5 篇   → A:1  B:1  C:1  D:1  E:1
   *  6+ 篇  → A:1  B:1  C:1  D:1  E:其餘全部
   */
  if (articleIds.length <= 3) {
    stages.E = [...articleIds];
  } else {
    // 保證最後至少 1 篇進 E，其餘按 A-D 順序分配
    const forPipeline = articleIds.slice(0, Math.min(4, articleIds.length - 1));
    const forPublish  = articleIds.slice(Math.min(4, articleIds.length - 1));
    forPipeline.forEach((id, i) => {
      if (i === 0) stages.A.push(id);
      else if (i === 1) stages.B.push(id);
      else if (i === 2) stages.C.push(id);
      else stages.D.push(id);
    });
    stages.E = forPublish;
  }

  log('📋', `Stage A（草稿）：${stages.A.length} 篇`);
  log('📋', `Stage B（已寫稿）：${stages.B.length} 篇`);
  log('📋', `Stage C（已核查）：${stages.C.length} 篇`);
  log('📋', `Stage D（已核准）：${stages.D.length} 篇`);
  log('📋', `Stage E（已發布）：${stages.E.length} 篇\n`);

  // Stage B：寫稿
  for (const id of stages.B) {
    await writeDraft(id);
    await sleep(DELAY_MS);
  }

  // Stage C：寫稿 + 核查
  for (const id of stages.C) {
    const drafted = await writeDraft(id);
    await sleep(DELAY_MS);
    if (drafted) { await factCheck(id); await sleep(DELAY_MS); }
  }

  // Stage D：寫稿 + 核查 + 核准
  for (const id of stages.D) {
    const drafted = await writeDraft(id);
    await sleep(DELAY_MS);
    if (!drafted) continue;
    await factCheck(id);
    await sleep(DELAY_MS);
    await approve(id);
    await sleep(DELAY_MS);
  }

  // Stage E：寫稿 + 核查 + 核准 + 發布
  for (const id of stages.E) {
    const drafted = await writeDraft(id);
    await sleep(DELAY_MS);
    if (!drafted) {
      log('⏭️', `  寫稿失敗，跳過後續步驟 [${id.slice(0, 8)}]（文章保留在草稿，避免英文原文被發布）`);
      continue;
    }
    await factCheck(id);
    await sleep(DELAY_MS);
    await approve(id);
    await sleep(DELAY_MS);
    await publish(id);
    await sleep(DELAY_MS);
  }

  // ── Phase 3：生成電子報 ───────────────────────────────────────────────────
  console.log('\n── Phase 3  生成電子報草稿 ────────────────────────────────────\n');
  await generateNewsletter();

  // ── 最終摘要 ──────────────────────────────────────────────────────────────
  console.log('\n' + '═'.repeat(60));

  const finalArticles = await apiCall('GET', '/api/articles?admin=true', null);
  const total = finalArticles.data?.items?.length ?? 0;

  const finalNewsletters = await apiCall('GET', '/api/newsletters', null);
  const nlTotal = finalNewsletters.data?.items?.length ?? 0;

  console.log('\n🎉  Seed 完成！');
  console.log(`    文章總數：${total} 篇`);
  console.log(`    電子報總數：${nlTotal} 份`);
  console.log('\n    各流水線階段概覽：');

  const byStage = {
    '📥 草稿（入庫待寫）': stages.A.length,
    '✍️  已寫稿（待核查）': stages.B.length,
    '🔬 已核查（待核准）': stages.C.length,
    '✅ 已核准（待發布）': stages.D.length,
    '🌐 已發布（公開上線）': stages.E.length,
  };
  Object.entries(byStage).forEach(([label, n]) => {
    if (n > 0) console.log(`    ${label}：${n} 篇`);
  });

  console.log('\n    現在可以打開 Admin 後台，每一頁都有真實資料可操作。');
  console.log('    http://localhost:3000/admin\n');
  console.log('═'.repeat(60) + '\n');
}

main().catch(e => {
  console.error('\n❌  執行錯誤：', e);
  process.exit(1);
});
