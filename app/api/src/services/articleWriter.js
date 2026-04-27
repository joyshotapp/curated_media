import { callLLM } from "./llmProvider.js";
import { runFactCheck } from "./factChecker.js";
import { extractMainContentFromHtml, stripHtmlToText, tokenizeSentences } from "./pipelineUtils.js";
import { getEnabledContentTypes, resolveContentTypeMeta } from "./contentTypeRegistry.js";

// ── 各 content_type 的結構骨架（給 LLM 的章節建議，防止每篇都套同一公式）────
const CONTENT_TYPE_STRUCTURES = {
  market_report: [
    "## 這份數字說了什麼",
    "## 誰跑在前面，誰掉了隊",
    "## 表面之下的結構性原因",
    "## 決策者實際需要做的事"
  ],
  policy_analysis: [
    "## 真正的問題是什麼",
    "## 政策核心與爭議點",
    "## 對企業的直接衝擊",
    "## 現在該看什麼、做什麼"
  ],
  company_strategy: [
    "## 這家公司在下什麼棋",
    "## 背後的商業邏輯",
    "## 競爭對手的反應與壓力",
    "## 對台灣市場的連帶影響"
  ],
  tech_deep_dive: [
    "## 技術本身解決了什麼問題",
    "## 為什麼現在才出現",
    "## 部署門檻與真實限制",
    "## 五年後這件事會變成什麼"
  ],
  weekly_brief: [
    "## 本週最重要的一件事",
    "## 三個值得追蹤的訊號",
    "## 一個被忽略的細節",
    "## 下週要看什麼"
  ],
  case_study: [
    "## 問題從哪裡來",
    "## 他們怎麼做的",
    "## 真正有效的是什麼",
    "## 換作是你，可以複製什麼"
  ]
};

function getArticleSpec(contentType = "policy_analysis", contentTypes) {
  const enabledContentTypes = getEnabledContentTypes(contentTypes);
  const fallbackId = enabledContentTypes[0]?.id || "policy_analysis";
  const meta = resolveContentTypeMeta(contentType, contentTypes) || resolveContentTypeMeta(fallbackId, enabledContentTypes);

  // 優先用 DB 設定的結構，其次用本地多樣化骨架，最後用通用骨架
  const structure = (Array.isArray(meta?.structure) && meta.structure.length)
    ? meta.structure
    : (CONTENT_TYPE_STRUCTURES[contentType] || CONTENT_TYPE_STRUCTURES[fallbackId] || [
        "## 核心事件",
        "## 為什麼重要",
        "## 背後的驅動力",
        "## 決策者該怎麼看"
      ]);

  return {
    ...meta,
    label: meta?.label || "政策解讀",
    minWords: meta?.min_words || 2000,
    maxWords: meta?.max_words || 3000,
    goal: meta?.prompt_goal || meta?.description || "政策影響分析",
    structure
  };
}

function looksLikeHtml(text = "") {
  return /<\/?[a-z][\s\S]*>/i.test(text);
}

function normalizeWhitespace(text = "") {
  return text.replace(/\s+/g, " ").trim();
}

function extractSourceText(article) {
  const original = article.original_content || "";
  let sourceText = "";

  if (looksLikeHtml(original)) {
    const extracted = extractMainContentFromHtml(original);
    sourceText = extracted.cleanedText || stripHtmlToText(original);
  } else {
    sourceText = original;
  }

  sourceText = normalizeWhitespace(sourceText);

  if ((!sourceText || sourceText.length < 200) && article.full_text) {
    sourceText = normalizeWhitespace(article.full_text);
  }

  return sourceText;
}

function extractEvidenceLines(sourceText = "") {
  const sentences = tokenizeSentences(sourceText)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const numeric = sentences.filter((sentence) => /\d/.test(sentence)).slice(0, 12);
  const descriptive = sentences.filter((sentence) => !/\d/.test(sentence)).slice(0, 18);

  return [...numeric, ...descriptive].slice(0, 24);
}

function stripMarkdown(text = "") {
  return text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`>#-]/g, "")
    .replace(/\[(.*?)\]\((.*?)\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function stripDecorativeQuotes(text = "") {
  return text
    .replace(/「([^」]+)」/g, "$1")
    .replace(/『([^』]+)』/g, "$1");
}

function countBodyChars(markdown = "") {
  return stripMarkdown(markdown).length;
}

function estimateReadTimeMinutes(markdown = "") {
  return Math.max(1, Math.ceil(countBodyChars(markdown) / 420));
}

function extractSections(markdown = "") {
  return (markdown.match(/^##\s+.+$/gm) || [])
    .map((line) => line.replace(/^##\s+/, "").slice(0, 25).trim())
    .filter(Boolean);
}

function sanitizeArray(value, fallback = []) {
  if (!Array.isArray(value)) return fallback;
  return value.map((item) => String(item || "").trim()).filter(Boolean);
}

/**
 * 清理 LLM 輸出中常見的排版污染：
 * 1. 段落內的硬換行（PDF/HTML 複製痕跡）：句子中間的 \n 不跟隨 ## 標題
 * 2. 中文字之間的多餘空白（例如「成 長 65%」）
 * 3. 連續空行超過兩行的壓縮
 */
function cleanMarkdownBody(text = "", knownHeadings = []) {
  // Step -1: 用 indexOf 找到全文中每個已知標題的出現，若後面緊跟非換行字元則插入 \n\n
  // 比逐行 startsWith 更可靠：不受 \r\n vs \n 或字元細微差異影響
  const allFallbackHeadings = Object.values(CONTENT_TYPE_STRUCTURES).flat();
  const allKnownHeadings = knownHeadings.length > 0
    ? [...new Set([...knownHeadings, ...allFallbackHeadings])]
    : allFallbackHeadings;
  // 確保格式為 ## xxx（含前綴）
  const normalizedHeadings = allKnownHeadings
    .map(h => (h.startsWith("## ") ? h : "## " + h))
    .filter(h => h.length > 3);

  let result = text;
  for (const h of normalizedHeadings) {
    let idx = 0;
    while ((idx = result.indexOf(h, idx)) >= 0) {
      const afterIdx = idx + h.length;
      const charAfter = result[afterIdx];
      // 若標題後緊接非換行字元，插入 \n\n 強制分段
      if (charAfter !== undefined && charAfter !== "\n" && charAfter !== "\r") {
        result = result.slice(0, afterIdx) + "\n\n" + result.slice(afterIdx);
        idx = afterIdx + 2;
      } else {
        idx = afterIdx;
      }
    }
  }

  return result
    // Step 0: 確保 ## 標題行後面有空行
    .replace(/(^#{1,6} .+$)\n(?!\n)/gm, "$1\n\n")
    // Step 1: 合併段落內的硬換行（不是空行、不是標題行、不是清單項目）
    .replace(/([^\n])\n(?!\n)(?!#)(?! )(?![-*])/g, (_, before) => before)
    // Step 2: 清理中文字之間因合併產生的多餘空格（「成 長」→「成長」）；只清除空格/tab，不動換行
    .replace(/([\u4e00-\u9fff])[ \t]+([\u4e00-\u9fff])/g, "$1$2")
    // Step 3: 壓縮超過兩個連續空行
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeDraftOutput(article, draft, structure = []) {
  const raw = stripDecorativeQuotes(String(draft.full_text || "").trim());
  if (!raw) {
    throw new Error("article_draft_missing_body");
  }
  const markdown = cleanMarkdownBody(raw, structure);

  return {
    id: article.id,
    title: String(draft.title || article.title || "").trim(),
    subtitle: String(draft.subtitle || "").trim() || null,
    deck: String(draft.deck || "").trim() || null,
    summary: String(draft.summary || article.summary || "").trim(),
    key_points: sanitizeArray(draft.key_points).slice(0, 5),
    why_it_matters: String(draft.why_it_matters || "").trim() || null,
    big_picture: String(draft.big_picture || "").trim() || null,
    what_to_watch: String(draft.what_to_watch || "").trim() || null,
    taiwan_angle: String(draft.taiwan_angle || article.taiwan_angle || "").trim() || null,
    full_text: markdown,
    sections: extractSections(markdown),
    read_time_minutes: Number.isFinite(draft.read_time_minutes)
      ? Math.max(1, Math.round(draft.read_time_minutes))
      : estimateReadTimeMinutes(markdown),
    status: article.status || "draft",
    review_status: article.review_status || "draft",
    source_region: article.source_region || null,
    source_country: article.source_country || null,
    source_lang: article.source_lang || null,
    content_type: article.content_type || "policy_analysis",
    original_content: article.original_content || null,
    url: article.url,
    topics: article.topics || [],
    importance_score: article.importance_score || 5,
    trust_level: article.trust_level || "medium",
    author: article.author || null
  };
}

// ── 虛擬編輯風格指令表 ────────────────────────────────────────────────────────
const EDITOR_STYLE_PROMPTS = {
  "經濟學人式": `【寫作風格：仿 The Economist】
- 開場設置一個悖論或反直覺問題，不要用顯而易見的新聞開場
- 全文持有一個明確立場，不做「各有利弊」的分析，從頭到尾支持一個論點
- 每個句子都有功能，節奏壓縮，信息密度高，不寫廢話
- 結尾必須出人意料：一個反轉、反諷、或更深層洞察，讓讀者重新審視全文
- 語氣自信：「本刊認為……」而非「各方意見不一」
- 標題設計有創意，可以是雙關或帶有諷刺意味`,
  "FT式": `【寫作風格：仿 Financial Times】
- 倒金字塔結構：第一段就給最重要的信息（誰、做了什麼、多少、何時），不寫暖機段落
- 消息來源透明：公司名稱、分析師機構和姓名均須標明；若必須匿名要說明原因
- 語氣冷靜中立，不說「令人震驚」或「前所未有」，陳述事實讓讀者自行判斷
- 企業策略與政策環境交叉分析：把商業決策和政策背景放在一起解釋
- 全球視野但有具體錨點，不說「全球趨勢」等空話`,
  "彭博式": `【寫作風格：仿 Bloomberg Businessweek】
- 開場以一個具體人物在具體時間、地點做一件有象徵意義的事切入
- 人物是產業趨勢的縮影，透過人物的決策、掙扎、選擇來理解整個產業
- 精確的感官細節：辦公室陳設、人物說話時的停頓、具體的數字和場景
- 數據與敘事交織，不讓故事和數據分離：「他按下那個按鍵——那天輝達市值增加了 200 億」
- 結構：場景→衝突→分析→場景回歸，完成故事的閉環`,
  "日経式": `【寫作風格：仿日本経済新聞】
- 嚴格倒三角：第一段必須包含誰、做了什麼、多少、何時，讀者只讀第一段就掌握核心事實
- 每段至少一個具體數字，不說「大幅增加」只說「增加 X%，較去年同期」
- 消息來源明確，有公司名、有時間點，不用無法查核的模糊說法
- 語氣最中性，幾乎不帶感情色彩，讓數字和事實自己說話
- 企業視角為主：優先分析對企業盈利、股價、戰略的影響而非一般民眾影響`,
  "林洧楨式": `【寫作風格：仿林洧楨（商業週刊）】
- 開場以意外的現場細節切入：一個動作、一個物件、一個你不會預期在報導裡看到的畫面
- 人物是主角，趨勢是配角：透過具體的人、具體的身體感受、具體的故事呈現產業
- 可使用第一人稱在場感（我走進、我看到），拉讀者進現場成為目擊者
- 引用精準：一篇文章只用最有力的那一兩句直接引言，不堆砌大量訪談
- 結尾不說教：回到開頭場景，或讓一個人物最後說一句話，讓讀者自己體會`,
};

function buildWriterMessages(article, sourceText, spec, attempt = 1, editorStyle = null) {
  const evidenceLines = extractEvidenceLines(sourceText)
    .map((line, index) => `${index + 1}. ${line}`)
    .join("\n");

  const retryInstruction = attempt > 1
    ? "\n補充要求：上一次版本篇幅不足。這一次請擴大每個段落的分析深度與上下文，但仍不得新增來源沒有的事實。"
    : "";

  const styleInstruction = editorStyle && EDITOR_STYLE_PROMPTS[editorStyle]
    ? `\n\n${EDITOR_STYLE_PROMPTS[editorStyle]}`
    : "";

  return [
    {
      role: "system",
      content: `你是一位資深科技與商業媒體主編，負責把真實來源改寫成可發布的繁體中文長篇文章。

═══ 鐵則（不得違反）═══
1. 只能根據來源材料寫作，不得補充來源外的新事實、數字、人名、公司、時間、引言
2. 不得虛構案例、背景、評論、推論結果
3. 若來源沒有提供資訊，就不要寫
4. 文章必須是繁體中文，可保留必要英文專有名詞
5. 文章需要是「媒體成稿」，不是條列摘要，不是翻譯草稿
6. 正文請使用 Markdown，章節標題格式嚴格如下：
   - 每個章節用 ## 開頭，標題後必須緊接一個空行，再開始段落文字
   - 正確寫法：## 標題\n\n第一段文字
   - 禁止寫法：## 標題直接接文字（標題與段落黏在一起）
7. 章節數量：嚴格使用建議骨架中的章節，不得新增「結語」「總結」「小結」等額外章節
8. 內容必須明確服務台灣企業決策者
9. 禁止使用「一定會」「保證」「毫無疑問」等絕對語氣
10. 除非來源中有明確引言，否則不要使用「」或『』來包住詞句

═══ 文筆要求（必須遵守）═══
【禁止翻譯腔句式】以下句型一律禁用，改用台灣財經媒體的自然中文：
  ✗「整體趨勢暗示兩個並行議題」→ ✓「這裡有兩件事值得同時注意」
  ✗「這一概念直接回應了在實務上常見的幾項痛點」→ ✓「這個設計是為了解決企業常踩的三個坑」
  ✗「對企業與投資人的意義」（作為標題）→ 改用有行動感的標題如「決策者該怎麼看」
  ✗「值得注意的是……」「不可忽視的是……」→ 直接說重點

【禁止萬用開場白】以下開場一律不准用：
  ✗「隨著 AI 持續發展……」
  ✗「在數位轉型的浪潮下……」
  ✗「近年來，XX 已成為……」
  → 直接從最有張力的事實、數字、場景或矛盾切入

【必須有編輯主張】
每篇文章必須有至少一句明確的編輯判斷句，例如：
  「這個數字背後說明的，不只是預算增加，而是 XX 正在發生根本性的轉變。」
  「真正的問題不是技術，而是 XX。」
  「這份調查最值得注意的不是榜首，而是末位的那個數字。」

【結構要多樣化】
不得使用「市場訊號 → 關鍵數據 → 對企業的意義 → 風險提醒」這個固定公式。
根據文章類型選擇不同的章節結構（見 content_type 說明），讓每篇文章都有不同的敘事節奏。${styleInstruction}

請輸出合法 JSON，不要任何額外說明。`
    },
    {
      role: "user",
      content: `請把以下來源改寫成一篇「${spec.label}」成稿。

文章要求：
- 類型：${spec.label}
- 目標字數：${spec.minWords}-${spec.maxWords} 字
- 任務說明：${spec.goal}
- 章節骨架（嚴格照此順序，每個 ## 標題後必須有空行，不可新增額外章節）：
${spec.structure.join("\n")}

來源 metadata：
- 原標題：${article.title || "未提供"}
- 來源 URL：${article.url || "未提供"}
- 原文語言：${article.source_lang || "未提供"}
- 區域：${article.source_region || "未提供"}
- 國家：${article.source_country || "未提供"}
- 主題：${Array.isArray(article.topics) ? article.topics.join("、") : ""}
- 既有摘要：${article.summary || "未提供"}

來源正文（可直接引用的事實基礎）：
${sourceText.slice(0, 12000)}

重點證據句：
${evidenceLines || "無"}
${retryInstruction}

請回傳 JSON：
{
  "title": "重新整理後的標題",
  "subtitle": "一句副標，補充主題與讀者價值",
  "deck": "2-3 句導言，說明這篇文章核心重點",
  "summary": "2-3 句摘要，聚焦企業決策意義",
  "key_points": ["3-5 個快速掌握重點"],
  "why_it_matters": "說明為何重要",
  "big_picture": "更大的產業或政策脈絡",
  "what_to_watch": "接下來要觀察的事",
  "taiwan_angle": "對台灣企業或市場的具體意義",
  "full_text": "Markdown 正文，至少 4 個 ## 標題，達到目標字數",
  "read_time_minutes": 8
}`
    }
  ];
}

async function generateDraftWithLLM(article, sourceText, spec, editorStyle = null) {
  let lastDraft = null;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const result = await callLLM(
      "t08_article",
      buildWriterMessages(article, sourceText, spec, attempt, editorStyle),
      { jsonMode: true, maxTokens: 5200 },
      article.id
    );

    if (!result) continue;
    const draft = normalizeDraftOutput(article, result, spec.structure);
    lastDraft = draft;

    const minChars = Math.round(spec.minWords * 0.65);
    if (countBodyChars(draft.full_text) >= minChars) {
      return draft;
    }
  }

  if (lastDraft) return lastDraft;
  throw new Error("article_draft_generation_failed");
}

export async function createArticleDraft(article, { contentTypes, editorStyle } = {}) {
  const sourceText = extractSourceText(article);
  if (!sourceText || sourceText.length < 400) {
    throw new Error("article_source_too_short_for_writing");
  }

  const spec = getArticleSpec(article.content_type, contentTypes);
  const generated = await generateDraftWithLLM(article, sourceText, spec, editorStyle || null);

  const factCheckResult = await runFactCheck({
    ...article,
    ...generated
  });

  const reviewStatus = factCheckResult.status === "pass" ? "pending_review" : "draft";
  const status = factCheckResult.status === "pass" ? "ready" : "needs_review";

  return {
    article: {
      ...article,
      ...generated,
      status,
      review_status: reviewStatus,
      fact_check_result: factCheckResult,
      source_quotes: factCheckResult.source_quotes || article.source_quotes || []
    },
    fact_check_result: factCheckResult,
    review_status: reviewStatus,
    source_text_length: sourceText.length
  };
}
