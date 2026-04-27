// scripts/audit-all-articles.mjs
// 批次檢查 19 篇文章的內容品質

const ADMIN_KEY = process.env.ADMIN_API_KEY || '%U=snBfI)g;DQ5Iw%SE7k*=^f(X{\ecy';
const API = 'http://127.0.0.1:8787';

async function getArticles() {
  const r = await fetch(`${API}/api/articles?limit=100`, {
    headers: { 'X-Admin-Key': ADMIN_KEY }
  });
  const data = await r.json();
  return data.items || data;
}

async function auditArticle(article) {
  const issues = [];
  const id = article.id || article.article_id;
  const title = article.title || '';
  const source = article.source || '';
  const url = article.url || '';
  const status = article.status || '';
  const reviewStatus = article.review_status || '';
  const fullText = article.full_text || '';
  const summary = article.summary || '';
  const keyPoints = Array.isArray(article.key_points) ? article.key_points : [];
  const heroImage = article.hero_image_url || '';
  const factCheck = article.fact_check_result || null;
  const sourceQuotes = Array.isArray(article.source_quotes) ? article.source_quotes : [];
  const subtitle = article.subtitle || '';
  const deck = article.deck || '';
  const taiwanAngle = article.taiwan_angle || '';
  const whyItMatters = article.why_it_matters || '';
  const bigPicture = article.big_picture || '';
  const whatToWatch = article.what_to_watch || '';

  // 1. 圖片檢查
  if (!heroImage) {
    issues.push({ severity: 'error', type: 'no_hero_image', detail: '缺少 hero image' });
  } else if (heroImage.includes('gettyimages') || heroImage.includes('shutterstock') || heroImage.includes('apimages')) {
    issues.push({ severity: 'error', type: 'copyright_image', detail: `第三方版權圖片: ${heroImage.substring(0, 80)}` });
  } else if (heroImage.includes('localhost') || heroImage.includes('127.0.0.1')) {
    // OK - local AI generated
  } else if (!heroImage.startsWith('http')) {
    issues.push({ severity: 'warning', type: 'invalid_image_url', detail: `圖片 URL 格式異常: ${heroImage.substring(0, 60)}` });
  }

  // 2. 來源標示檢查
  if (source === 'WEB') {
    issues.push({ severity: 'warning', type: 'generic_source', detail: `來源標示為「WEB」，無資訊量` });
  }

  // 4. 內容長度檢查（中文用字元計數，英文用詞計數）
  const noSpaces = fullText.replace(/\s/g, '');
  const charCount = noSpaces.length;
  const wordCount = fullText.split(/\s+/).length;
  // 中文文本用字元計數，英文用詞計數
  const effectiveLength = charCount > wordCount ? charCount : wordCount;
  if (effectiveLength < 200) {
    issues.push({ severity: 'warning', type: 'short_content', detail: `內容過短: ${effectiveLength} 字` });
  }

  // 4. 事實核查檢查
  if (!factCheck) {
    issues.push({ severity: 'error', type: 'no_fact_check', detail: '缺少事實核查結果' });
  } else {
    if (factCheck.status === 'fail') {
      issues.push({ severity: 'error', type: 'fact_check_fail', detail: `事實核查未通過 (${factCheck.error_count} 個錯誤)` });
    } else if (factCheck.status === 'warning') {
      issues.push({ severity: 'warning', type: 'fact_check_warning', detail: `事實核查有警示 (${factCheck.warning_count} 個)` });
    }

    // 核查細項
    const checks = factCheck.checks || {};
    if (checks.source_accessible === false) {
      issues.push({ severity: 'warning', type: 'source_inaccessible', detail: '來源 URL 無法存取' });
    }
    if (checks.numbers_verified === false) {
      issues.push({ severity: 'warning', type: 'numbers_unverified', detail: '數字未驗證' });
    }
    if (checks.quotes_verified === false) {
      issues.push({ severity: 'warning', type: 'quotes_unverified', detail: '引用未驗證' });
    }

    // 狀態與細項矛盾
    if (factCheck.status === 'pass' && (
      checks.source_accessible === false ||
      checks.numbers_verified === false ||
      checks.quotes_verified === false
    )) {
      issues.push({ severity: 'warning', type: 'status_mismatch', detail: '核查狀態 pass 但細項有否' });
    }
  }

  // 5. 引用追溯檢查
  if (sourceQuotes.length === 0) {
    issues.push({ severity: 'warning', type: 'no_source_quotes', detail: '缺少引用追溯' });
  }

  // 6. 狀態檢查
  if (status !== 'published') {
    issues.push({ severity: 'info', type: 'not_published', detail: `狀態: ${status}` });
  }
  if (reviewStatus !== 'published') {
    issues.push({ severity: 'info', type: 'not_reviewed', detail: `審核狀態: ${reviewStatus}` });
  }

  // 7. 編輯欄位檢查
  const hasSubtitle = !!subtitle;
  const hasDeck = !!deck;
  const hasKeyPoints = keyPoints.length > 0;
  const hasTaiwanAngle = !!taiwanAngle;
  const hasWhyItMatters = !!whyItMatters;
  const hasBigPicture = !!bigPicture;
  const hasWhatToWatch = !!whatToWatch;

  return {
    id: id?.substring(0, 8),
    title: title.substring(0, 50),
    source,
    status,
    reviewStatus,
    charCount,
    wordCount,
    effectiveLength,
    hasSubtitle,
    hasDeck,
    hasKeyPoints,
    hasTaiwanAngle,
    hasWhyItMatters,
    hasBigPicture,
    hasWhatToWatch,
    sourceQuoteCount: sourceQuotes.length,
    factCheckStatus: factCheck?.status || 'none',
    factCheckChecks: factCheck?.checks || {},
    heroImage: heroImage ? (heroImage.includes('localhost') ? 'AI-generated' : heroImage.substring(0, 60)) : 'MISSING',
    issues
  };
}

async function main() {
  console.log('=== 批次檢查所有文章 ===\n');

  const articles = await getArticles();
  console.log(`共 ${articles.length} 篇文章\n`);

  const results = [];
  for (const article of articles) {
    const result = await auditArticle(article);
    results.push(result);
  }

  // 統計
  const errorCount = results.filter(r => r.issues.some(i => i.severity === 'error')).length;
  const warningCount = results.filter(r => r.issues.some(i => i.severity === 'warning')).length;
  const cleanCount = results.filter(r => r.issues.length === 0).length;

  console.log('=== 統計 ===');
  console.log(`✅ 完全乾淨: ${cleanCount}`);
  console.log(`⚠️ 有警示: ${warningCount}`);
  console.log(`❌ 有錯誤: ${errorCount}\n`);

  // 詳細列表
  console.log('=== 詳細檢查結果 ===\n');
  for (const r of results) {
    const statusIcon = r.status === 'published' ? '🟢' : '🔵';
    const fcIcon = r.factCheckStatus === 'pass' ? '✅' : r.factCheckStatus === 'warning' ? '⚠️' : r.factCheckStatus === 'fail' ? '❌' : '⬜';
    const imgIcon = r.heroImage === 'AI-generated' ? '🎨' : r.heroImage === 'MISSING' ? '❌' : '🖼️';

    console.log(`${statusIcon} ${r.id} | ${r.title}`);
    console.log(`   來源: ${r.source} | 長度: ${r.effectiveLength} (chars=${r.charCount}, words=${r.wordCount}) | 核查: ${fcIcon} ${r.factCheckStatus} | 圖片: ${imgIcon} ${r.heroImage}`);
    console.log(`   欄位: subtitle=${r.hasSubtitle} deck=${r.hasDeck} keyPoints=${r.hasKeyPoints} taiwan=${r.hasTaiwanAngle} why=${r.hasWhyItMatters} big=${r.hasBigPicture} watch=${r.hasWhatToWatch}`);
    console.log(`   引用: ${r.sourceQuoteCount} 條`);

    if (r.issues.length > 0) {
      for (const issue of r.issues) {
        const icon = issue.severity === 'error' ? '❌' : issue.severity === 'warning' ? '⚠️' : 'ℹ️';
        console.log(`   ${icon} [${issue.type}] ${issue.detail}`);
      }
    }
    console.log();
  }

  // 錯誤摘要
  const errorArticles = results.filter(r => r.issues.some(i => i.severity === 'error'));
  if (errorArticles.length > 0) {
    console.log('\n=== 需要處理的錯誤 ===\n');
    for (const r of errorArticles) {
      console.log(`🔴 ${r.id} | ${r.title}`);
      for (const issue of r.issues) {
        if (issue.severity === 'error') {
          console.log(`   ❌ ${issue.type}: ${issue.detail}`);
        }
      }
      console.log();
    }
  }
}

main().catch(console.error);
