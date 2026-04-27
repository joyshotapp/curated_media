/**
 * 核准文章的前置條件檢查。
 *
 * 政策：
 *  - 未做核查           → 硬擋（必須先跑事實核查）
 *  - 核查結果為 fail    → 硬擋（有明確錯誤，不可發布）
 *  - 核查結果為 warning → 硬擋（有疑慮即不可對外發布，媒體標準）
 *  - 核查細項任一為否   → 硬擋（來源不可達/數字未驗證，不可發布）
 *  - 核查結果為 pass    → 放行
 */
export function getArticleApprovalFailure(factCheckResult) {
  if (!factCheckResult) {
    return {
      error: "fact_check_required",
      message: "文章尚未執行事實核查，無法核准。請先到 AI 編輯室執行事實核查。",
      issues: []
    };
  }

  if (factCheckResult.status === "fail") {
    return {
      error: "fact_check_failed",
      message: "事實核查有明確錯誤（fail），請修正後重新核查再核准。",
      issues: factCheckResult.issues || []
    };
  }

  // 核查細項檢查：任一核心細項為否 → 硬擋
  const checks = factCheckResult.checks || {};
  const criticalIssues = [];
  if (checks.source_accessible === false) {
    criticalIssues.push({ severity: "error", type: "source_inaccessible", detail: "原始來源 URL 無法存取，無法完成完整核查。" });
  }
  if (checks.numbers_verified === false) {
    criticalIssues.push({ severity: "error", type: "numbers_unverified", detail: "文章內數字無法在原始來源中驗證。" });
  }
  if (checks.quotes_verified === false) {
    criticalIssues.push({ severity: "warning", type: "quotes_unverified", detail: "文章內引用無法在原始來源中驗證。" });
  }

  if (criticalIssues.some(i => i.severity === "error")) {
    return {
      error: "fact_check_critical",
      message: "事實核查核心細項未通過，請修正後重新核查再核准。",
      issues: criticalIssues
    };
  }

  if (factCheckResult.status === "warning") {
    return {
      error: "fact_check_warning",
      message: "事實核查有警示項目（warning），依媒體標準不允許核准發布。請修正疑慮後重新核查，確認通過（pass）再核准。",
      issues: factCheckResult.issues || []
    };
  }

  // pass → 放行
  return null;
}

/**
 * 核准時若有 warning，回傳摘要給前端顯示。
 * 不阻擋，純粹提示。
 */
export function getApprovalWarnings(factCheckResult) {
  if (!factCheckResult || factCheckResult.status !== "warning") return null;
  return {
    warning: "fact_check_warning",
    message: "事實核查有警示項目（例如原文無法連線），但總編輯已確認核准。",
    issues: factCheckResult.issues || []
  };
}

export function getNewsletterSendFailure(newsletter) {
  if (newsletter.review_result?.gate_result !== "pass") {
    return { error: "review_pass_required" };
  }

  if (newsletter.manual_check && newsletter.manual_check.all_passed === false) {
    return { error: "manual_check_failed" };
  }

  return null;
}

/**
 * 數字一致性檢查：標題/摘要/內文/快速掌握的關鍵金額必須一致。
 * 提取所有「數字 + 單位（億/萬/百萬/billion/million）」後，
 * 檢查是否有多個不同數值指向同一個主張。
 */
export function checkNumberConsistency(article) {
  const title = article.title || "";
  const subtitle = article.subtitle || "";
  const deck = article.deck || "";
  const summary = article.summary || "";
  const keyPoints = Array.isArray(article.key_points) ? article.key_points : [];
  const fullText = article.full_text || "";

  const allText = [title, subtitle, deck, summary, ...keyPoints, fullText];
  const text = allText.join("\n");

  // 提取「數字 + 單位」：例如 250億、25億、5億美元、1000億美金、25 billion
  const numberPattern = /([\d,]+\.?\d*)\s*(億|萬|兆|億美金|億美金|億台幣|億人民幣|億韓元|billion|million|萬美金|萬台幣|萬人民幣|萬韓元|美元|台幣|人民幣|韓元|元)?/gi;

  const claims = [];
  let match;
  while ((match = numberPattern.exec(text)) !== null) {
    const rawNum = match[1].replace(/,/g, "");
    const unit = (match[2] || "").toLowerCase();
    if (rawNum.length < 1) continue;
    const num = parseFloat(rawNum);
    if (isNaN(num) || num <= 0) continue;

    // 過濾純序號（1. 2. 3.）
    if (match[0].trim().match(/^\d+\.$/)) continue;

    // 過濾單一 1-9 整數
    if (num >= 1 && num <= 9 && !unit) continue;

    // 建立主張 key：數字（換算成億）+ 單位
    let normalizedNum = num;
    let normalizedUnit = unit;
    if (unit === "billion") {
      normalizedNum = num * 100; // 1 billion = 100 億
      normalizedUnit = "億";
    } else if (unit === "million") {
      normalizedNum = num * 0.1; // 1 million = 10 萬
      normalizedUnit = "萬";
    }

    const key = `${normalizedNum}${normalizedUnit}`;
    claims.push({ raw: match[0], normalized: key, context: match[0].trim() });
  }

  // 檢查是否有同一主張出現不同數值
  const claimGroups = {};
  for (const c of claims) {
    if (!claimGroups[c.normalized]) claimGroups[c.normalized] = [];
    claimGroups[c.normalized].push(c);
  }

  const issues = [];
  // 如果同一主張出現不同數值 → 不一致
  for (const [key, group] of Object.entries(claimGroups)) {
    if (group.length > 1) {
      const rawValues = [...new Set(group.map(c => c.raw))];
      if (rawValues.length > 1) {
        issues.push({
          severity: "error",
          type: "duplicate_claim_different_values",
          detail: `同一主張出現不同數值：「${rawValues.join(" vs ")}」`
        });
      }
    }
  }

  // 檢查標題與內文數字是否衝突
  const titleNums = new Set();
  const titleMatch = title.match(numberPattern);
  if (titleMatch) {
    for (const m of titleMatch) {
      const inner = m.match(/([\d,]+\.?\d*)\s*(億|萬|兆|billion|million|美元|美金|台幣|人民幣|韓元|元)?/i);
      if (inner) titleNums.add(inner[0].trim());
    }
  }

  const bodyNums = new Set();
  const bodyMatch = fullText.match(numberPattern);
  if (bodyMatch) {
    for (const m of bodyMatch) {
      const inner = m.match(/([\d,]+\.?\d*)\s*(億|萬|兆|billion|million|美元|美金|台幣|人民幣|韓元|元)?/i);
      if (inner) bodyNums.add(inner[0].trim());
    }
  }

  // 標題有數字但內文完全沒有 → 可能標題誇大
  if (titleNums.size > 0 && bodyNums.size === 0) {
    issues.push({
      severity: "warning",
      type: "title_numbers_not_in_body",
      detail: `標題有數字（${[...titleNums].join(", ")}）但內文未出現相同數字`
    });
  }

  return {
    pass: issues.length === 0,
    issues
  };
}

/**
 * 引用覆蓋檢查：重大數字主張必須有對應引用。
 * 若文章有 N 個重大數字主張，引用追溯至少要有 M 條（M >= N/2）。
 */
export function checkCitationCoverage(article) {
  const sourceQuotes = Array.isArray(article.source_quotes) ? article.source_quotes : [];
  const fullText = article.full_text || "";
  const summary = article.summary || "";
  const keyPoints = Array.isArray(article.key_points) ? article.key_points : [];

  // 提取重大數字主張（大於 10 的數字）
  const majorClaimPattern = /([\d,]+\.?\d*)\s*(億|萬|兆|billion|million|美元|美金|台幣|人民幣|韓元|元)/gi;

  const claims = [];
  let match;
  const allText = [summary, ...keyPoints, fullText].join("\n");
  while ((match = majorClaimPattern.exec(allText)) !== null) {
    const num = parseFloat(match[1].replace(/,/g, ""));
    if (num >= 10) { // 只檢查大於 10 的數字
      claims.push({ raw: match[0], context: match[0].trim() });
    }
  }

  if (claims.length === 0) {
    return { pass: true, issues: [] }; // 無重大主張，不需檢查
  }

  // 檢查引用覆蓋率
  const issues = [];

  // 若引用數 < 主張數/2 → 覆蓋不足
  if (sourceQuotes.length < Math.ceil(claims.length / 2)) {
    issues.push({
      severity: "error",
      type: "citation_insufficient",
      detail: `有 ${claims.length} 個重大數字主張，但只有 ${sourceQuotes.length} 條引用追溯（建議至少 ${Math.ceil(claims.length / 2)} 條）`
    });
  }

  // 檢查每個主張是否有對應引用
  const normalizedSource = (sourceQuotes.map(sq => (sq.source_url || "") + " " + (sq.source_title || "")).join(" ")).toLowerCase();

  for (const claim of claims) {
    const claimWords = claim.context.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    const matchCount = claimWords.filter(w => normalizedSource.includes(w)).length;
    const ratio = matchCount / Math.max(claimWords.length, 1);
    if (ratio < 0.3) {
      issues.push({
        severity: "warning",
        type: "claim_unattributed",
        detail: `主張「${claim.context}」缺乏對應引用`
      });
    }
  }

  return {
    pass: issues.length === 0,
    issues
  };
}

/**
 * 發布前置條件檢查（publish gate）。
 * 在 review_status 和 editorial draft 等基本門檻之後執行，
 * 確保稿件符合媒體業完整發布標準。
 *
 * 政策：
 *  - fact_check 不是 pass           → 硬擋
 *  - 改寫不足（plagiarism）          → 硬擋
 *  - 法律風險核查 fail               → 硬擋
 *  - 配圖相關性 fail                 → 硬擋
 */
export function getPublishFailure(article) {
  const fc = article.fact_check_result;

  // fact_check 必須是 pass（核准後若重新核查變成 warning/fail 也要擋）
  if (!fc || fc.status !== "pass") {
    return {
      error: "fact_check_not_passed",
      message: "事實核查結果不是 pass，無法發布。請重新執行事實核查，確認通過後再發布。"
    };
  }

  // 改寫充分度：n-gram 重複率過高
  if (fc.plagiarism?.checked && !fc.plagiarism.pass) {
    const pct = Math.round((fc.plagiarism.similarity_ratio || 0) * 100);
    return {
      error: "plagiarism_detected",
      message: `文章與原始來源重複率過高（${pct}%，媒體標準上限 70%），改寫不足，不可對外發布。請重新撰稿後再發布。`
    };
  }

  // 法律風險：LLM 核查 fail
  if (fc.legal_check?.available && fc.legal_check.verdict === "fail") {
    return {
      error: "legal_risk",
      message: "文章含有法律風險內容，無法發布。請修正後重新執行事實核查。",
      issues: fc.legal_check.issues || []
    };
  }

  // 配圖相關性：vision 核查 fail
  if (article.image_relevance?.verified && article.image_relevance.verdict === "fail") {
    const score = article.image_relevance.relevance_score ?? "?";
    return {
      error: "image_not_relevant",
      message: `配圖與文章主題不符（相關性 ${score}/100），請重新生成配圖後再發布。`
    };
  }

  return null;
}
