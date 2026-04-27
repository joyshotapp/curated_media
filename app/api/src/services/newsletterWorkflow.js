import { callLLM } from "./llmProvider.js";
import { pickEditorStyle } from "./styleRouter.js";
import { runPlagiarismGate } from "./plagiarismGate.js";

function uniqueNumbers(text = "") {
  return [...new Set(text.match(/\d+(\.\d+)?%?/g) || [])];
}

// ── Rule-based newsletter content builder (fallback) ─────────────────────────

function buildNewsletterContent(user, selectedArticles) {
  const profession = user.profession || "讀者";
  const industry = user.industry || "你的產業";
  const interests = (user.interests || []).join("、");
  const desiredAction = user.desired_action || "決策參考";

  const intro = `給 ${profession} 的本期重點整理：你目前關注 ${interests}，以下內容將從你的工作情境切入。`;

  const body = selectedArticles
    .map((article, i) => {
      const topics = (article.topics || []).join("、");
      const importance = article.importance_score ? `（重要性 ${article.importance_score}/10）` : "";
      return [
        `【${i + 1}】${article.title}${importance}`,
        `摘要：${article.summary}`,
        `對 ${industry} 的意義：${article.full_text}`,
        topics ? `相關主題：${topics}` : null,
        `來源：${article.url}`
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n─────────────────────\n\n");

  const allTopics = [...new Set(selectedArticles.flatMap((a) => a.topics || []))];
  const decisionContext = [
    "決策背景：本期內容的價值不只在於事件本身，而是協助判斷哪些外部變化可能影響內部資源配置、採購節奏、客戶需求或營運優先順序。請把每則資訊對應到現有專案、供應商、客戶組合與年度目標，避免只停留在新聞閱讀。",
    `營運觀察：對 ${industry} 來說，最需要留意的是主題之間是否開始互相牽動。若 ${allTopics.slice(0, 3).join("、") || "相關議題"} 同時出現在多個來源，通常代表市場訊號已從單點事件轉為可追蹤的趨勢，適合納入週會或月度檢討。`,
    "風險提醒：本電子報只根據列出的來源與摘要進行整理，不把趨勢描述延伸成確定預測。若要採取重大決策，建議再交叉檢查原始資料、內部數據與客戶回饋，並保留人工判斷空間。",
    "閱讀方式：建議先看每則摘要，再回到來源連結確認脈絡，最後把行動建議轉成團隊內部的待辦事項。若某個訊號與你手上的專案高度相關，可以把它標記為追蹤項目，後續持續比較不同來源是否出現一致描述。這樣能讓電子報從資訊推送，轉成可回顧、可分派、可累積的管理工具，並降低重要訊號被日常雜訊淹沒的機率，方便後續追蹤成效與責任歸屬。",
    "團隊討論題：哪些既有假設需要更新？哪些專案會受到影響？是否需要調整採購、庫存、產品規劃或客戶溝通節奏？哪些資訊還不足，需要安排下一輪查證？"
  ].join("\n\n");
  const action = [
    `本期行動建議（${desiredAction}）：`,
    `• 檢查與 ${allTopics.slice(0, 3).join("、")} 相關的決策清單，確認是否需要調整優先順序`,
    `• 與團隊同步本期重點，評估對 ${industry} 的短期影響`,
    `• 關注後續一到兩季可能出現的政策或供應鏈變動信號`
  ].join("\n");

  return `${intro}\n\n${"═".repeat(40)}\n\n${body}\n\n${"═".repeat(40)}\n\n${decisionContext}\n\n${"═".repeat(40)}\n\n${action}`;
}

// ── T06 LLM-powered newsletter generation ────────────────────────────────────

async function buildNewsletterContentWithLLM(user, selectedArticles) {
  const profession    = user.profession    || "企業主管";
  const industry      = user.industry      || "你的產業";
  const interests     = (user.interests || []).join("、");
  const desiredAction = user.desired_action || "決策參考";

  // T14: pick virtual editor style based on article topics & user profile
  const allTopics = [...new Set(selectedArticles.flatMap((a) => a.topics || []))];
  const editorStyle = pickEditorStyle({
    topics: allTopics,
    userIndustry: industry,
    region: user.source_region || user.region || ""
  });
  const styleInstruction = editorStyle
    ? `\n\n【編輯風格】請依照「${editorStyle.name}」風格撰寫：${editorStyle.description || ""}`
    : "";

  const articleSummaries = selectedArticles
    .map((a, i) =>
      `文章${i + 1}：${a.title}\n摘要：${a.summary || a.full_text?.slice(0, 300)}\n來源連結：${a.url}`
    )
    .join("\n\n");

  const result = await callLLM(
    "t06_generate",
    [
      {
        role: "system",
        content: `你是一位專業的商業情報電子報編輯，為台灣企業主管撰寫個人化情報整理。

撰寫規則：
1. 語言：全部使用繁體中文，禁止出現簡體字
2. 長度：850-1200 字
3. 語氣：專業直接，聚焦商業決策價值
4. 禁用詞：保證、一定會、毫無疑問（禁止絕對性語言）
5. 每篇文章摘要後必須附上來源連結
6. 從讀者的行業視角解讀每則資訊的實際影響
7. 結尾附上 2-3 條具體行動建議${styleInstruction}

只輸出電子報正文，不要加任何 JSON 或額外說明。`
      },
      {
        role: "user",
        content: `讀者資訊：
職業：${profession}
產業：${industry}
關注議題：${interests}
期望行動：${desiredAction}

本期文章：
${articleSummaries}

請生成個人化電子報。`
      }
    ],
    { jsonMode: false, maxTokens: 1800 }
  );

  return result || null;
}

// ── T07A Rule-based proposal creation (fallback) ──────────────────────────────

function createProposalRules({ user, selectedArticles }) {
  const claims = selectedArticles.map((article) => ({
    article_id: article.id,
    title: article.title,
    source_url: article.url,
    summary: article.summary,
    data_points: uniqueNumbers(`${article.summary} ${article.full_text}`),
    risk_level: article.status === "ready" ? "low" : "medium"
  }));

  const unsupported_claims_count = claims.filter((claim) => !claim.source_url).length;

  return {
    claims,
    unsupported_claims_count,
    overall_risk_level: unsupported_claims_count > 0 ? "medium" : "low"
  };
}

// ── T07A LLM-powered proposal structuring ────────────────────────────────────

async function createProposalWithLLM({ user, selectedArticles }) {
  const articleTexts = selectedArticles
    .map((a, i) =>
      `文章${i + 1} (id:${a.id})：${a.title}\n內容：${(a.summary || a.full_text || "").slice(0, 500)}\n來源：${a.url}`
    )
    .join("\n\n");

  const result = await callLLM(
    "t07a_proposal",
    `你是電子報編輯助理，協助整理文章提案。請分析以下文章，以 JSON 格式回傳：
{
  "claims": [
    {
      "article_id": "<文章id>",
      "title": "<文章標題>",
      "source_url": "<來源連結>",
      "summary": "<一句話重點>",
      "data_points": ["<文中具體數字或數據>"],
      "risk_level": "low" 或 "medium"（有明確來源為low，無來源為medium）
    }
  ],
  "unsupported_claims_count": <無來源連結的文章數量>,
  "overall_risk_level": "low" 或 "medium"
}

只輸出合法 JSON，不要任何說明文字。

讀者產業：${user.industry || "不明"}
文章清單：
${articleTexts}`
  );

  if (!result || !Array.isArray(result.claims)) return null;
  return result;
}

// ── T07 Rule-based review (fallback) ─────────────────────────────────────────

function reviewNewsletterRules({ content, selectedArticles }) {
  const sourceCorpus = selectedArticles
    .map((a) => `${a.summary} ${a.full_text} ${a.url} ${a.importance_score ?? ""} ${(a.topics || []).join(" ")}`)
    .join(" ");
  const normalizedContent = content
    .replace(/\d+\/\d+/g, "")
    .replace(/【\d+】/g, "")
    .replace(/^[\s]*\d+[\s]*[.、。]/gm, "");
  const contentNumbers = uniqueNumbers(normalizedContent);
  const sourceNumbers  = uniqueNumbers(sourceCorpus);
  const numeric_mismatch_count   = contentNumbers.filter((n) => !sourceNumbers.includes(n)).length;
  const citation_missing_count   = /https?:\/\//.test(content) ? 0 : 1;
  const unsupported_claims_count = /保證|一定會|毫無疑問/.test(content) ? 1 : 0;

  return {
    numeric_mismatch_count,
    citation_missing_count,
    unsupported_claims_count,
    gate_result:
      numeric_mismatch_count === 0 && citation_missing_count === 0 && unsupported_claims_count === 0
        ? "pass"
        : "fail"
  };
}

// ── T07 LLM-powered review ───────────────────────────────────────────────────

async function reviewNewsletterWithLLM({ content, selectedArticles }) {
  const sourceSummary = selectedArticles
    .map((a) => `[${a.title}] ${a.summary || ""} 來源：${a.url}`)
    .join("\n");

  const result = await callLLM(
    "t07_review",
    `你是電子報事實核查員，請審核電子報內容是否符合來源資料。

來源資料：
${sourceSummary}

電子報內容：
${content.slice(0, 3000)}

請以 JSON 格式回答（只輸出 JSON，不要說明文字）：
{
  "numeric_mismatch_count": <電子報中出現但來源沒有的具體數字個數，整數>,
  "citation_missing_count": <0 或 1，0=有來源連結，1=缺少來源連結>,
  "unsupported_claims_count": <使用「保證」「一定會」「毫無疑問」等絕對語言的次數，整數>,
  "gate_result": <"pass" 或 "fail"，三項全為0才是pass>,
  "issues": [<問題列表，若無問題則為空陣列>]
}`
  );

  if (
    !result ||
    typeof result.numeric_mismatch_count !== "number" ||
    typeof result.gate_result !== "string"
  )
    return null;

  return {
    numeric_mismatch_count:   result.numeric_mismatch_count,
    citation_missing_count:   result.citation_missing_count   ?? (result.gate_result === "pass" ? 0 : 1),
    unsupported_claims_count: result.unsupported_claims_count ?? 0,
    gate_result:              result.gate_result,
    llm_issues:               result.issues || []
  };
}

// ── Public exports ────────────────────────────────────────────────────────────

export async function createProposal({ user, selectedArticles }) {
  const llmResult = await createProposalWithLLM({ user, selectedArticles });
  return llmResult ?? createProposalRules({ user, selectedArticles });
}

export async function reviewNewsletter({ content, selectedArticles }) {
  const llmResult = await reviewNewsletterWithLLM({ content, selectedArticles });
  const baseResult = llmResult ?? reviewNewsletterRules({ content, selectedArticles });

  // T16A: run plagiarism similarity check against all source texts
  const sourceCorpus = selectedArticles
    .map((a) => `${a.summary || ""} ${a.full_text || ""}`.trim())
    .join(" ");
  const plagiarismResult = runPlagiarismGate(content, sourceCorpus);

  const gate_result =
    baseResult.gate_result === "pass" && plagiarismResult.gate_result === "pass" ? "pass" : "fail";

  return {
    ...baseResult,
    gate_result,
    plagiarism_risk_score: plagiarismResult.plagiarism_risk_score,
    plagiarism_gate: plagiarismResult.gate_result
  };
}

export function buildManualChecklist(reviewResult = null, overrides = {}) {
  return {
    numbers_checked:     overrides.numbers_checked ?? false,
    quotes_checked:      overrides.quotes_checked ?? false,
    dates_checked:       overrides.dates_checked ?? false,
    urls_checked:        overrides.urls_checked ?? false,
    review_flags_closed: overrides.review_flags_closed ?? (reviewResult?.gate_result === "pass")
  };
}

export function allChecksPassed(checklist = {}) {
  return Object.values(checklist).every(Boolean);
}

export async function createNewsletterDraft({ user, selectedArticles, proposalId }) {
  const llmContent = await buildNewsletterContentWithLLM(user, selectedArticles);
  const content    = llmContent ?? buildNewsletterContent(user, selectedArticles);
  return {
    proposal_id:  proposalId,
    user_id:      user.id,
    content,
    generated_at: new Date().toISOString(),
    generated_by: llmContent ? "llm" : "rules",
    sent_at:      null,
    status:       "draft"
  };
}
