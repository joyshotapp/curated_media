/**
 * editorialReviewer.js
 *
 * 編輯品質審查 Agent — 使用 DeepSeek V4 Flash
 *
 * 審查四個維度：
 *   1. 可讀性     — 句子長度、段落結構、白話程度
 *   2. 邏輯通順   — 論述是否有因果、段落銜接是否自然
 *   3. 台灣角度   — 是否點出對台灣讀者的意義、是否有本地視角
 *   4. 用語自然度 — 是否有翻譯腔、是否使用台灣慣用詞
 *
 * 輸出：結構化評分 + 具體改寫建議（至多 3 條）
 */

import { callLLM } from "./llmProvider.js";

const SYSTEM_PROMPT = `你是一位資深的台灣媒體編輯，擁有 20 年新聞編輯經驗，專長是把 AI 翻譯或生成的草稿打磨成真正適合台灣讀者閱讀的專業新聞稿。

你的任務是對一篇 AI 撰稿員寫好的中文文章草稿進行品質審查，你不需要核查事實（那是事實核查員的工作），你只審查文章的「閱讀品質」。

評分規則：
- 每個維度 1-10 分，10 分最高
- 必須給出「整體建議」：pass（可直接發布）/ revision_needed（需小幅修改）/ major_revision（需大幅重寫）
- suggestions 至多 3 條，每條都要夠具體，說清楚哪裡有問題、怎麼改`;

function buildPrompt(article) {
  const title = article.title || "（無標題）";
  const subtitle = article.subtitle || "";
  const deck = article.deck || "";
  const fullText = (article.full_text || "").slice(0, 4000); // 控制 token 用量

  return `請審查以下這篇文章草稿的編輯品質：

【標題】${title}
${subtitle ? `【副標】${subtitle}` : ""}
${deck ? `【摘要】${deck}` : ""}

【全文】
${fullText}

---

請以 JSON 格式回答（只輸出 JSON，不要加 markdown）：
{
  "scores": {
    "readability": <1-10整數，可讀性：句子長度、白話程度、不使用贅字>,
    "logic_flow": <1-10整數，邏輯通順：論述因果、段落銜接>,
    "taiwan_angle": <1-10整數，台灣角度：是否點出對台灣讀者的意義，有無本地視角>,
    "natural_language": <1-10整數，用語自然度：無翻譯腔，使用台灣慣用詞>
  },
  "overall_score": <四維平均，取整數>,
  "verdict": <"pass"|"revision_needed"|"major_revision">,
  "verdict_reason": "<一句話說明整體判斷依據>",
  "strengths": ["<做得好的地方1>", "<做得好的地方2>"],
  "suggestions": [
    {
      "dimension": "<readability|logic_flow|taiwan_angle|natural_language>",
      "issue": "<具體問題描述，10-30字>",
      "suggestion": "<具體改寫建議，20-60字>"
    }
  ],
  "taiwan_angle_note": "<針對台灣角度的具體說明：文章是否有明確點出台灣讀者為何應關心，是否有任何台灣在地連結>"
}`;
}

export async function runEditorialReview(article) {
  const draftText = article.full_text || "";

  // 沒有草稿就不能審
  if (draftText.trim().length < 100) {
    return {
      status: "skipped",
      reason: "no_draft",
      message: "文章尚未完成中文撰稿，無法進行品質審查。請先執行撰稿員。",
      reviewed_at: new Date().toISOString()
    };
  }

  const prompt = buildPrompt(article);

  const result = await callLLM(
    "t09_editorial",
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt }
    ],
    { jsonMode: true, maxTokens: 2000 },
    article.id
  );

  // LLM 失敗 → 回傳 fallback
  if (!result || typeof result.overall_score !== "number") {
    return {
      status: "error",
      reason: "llm_failed",
      message: "DeepSeek 審查服務暫時無法回應，請稍後再試。",
      reviewed_at: new Date().toISOString()
    };
  }

  // 正規化 verdict
  const verdict = ["pass", "revision_needed", "major_revision"].includes(result.verdict)
    ? result.verdict
    : result.overall_score >= 8 ? "pass"
    : result.overall_score >= 6 ? "revision_needed"
    : "major_revision";

  return {
    status: "done",
    model: "deepseek-v4-flash",
    reviewed_at: new Date().toISOString(),
    scores: result.scores || {},
    overall_score: result.overall_score,
    verdict,
    verdict_reason: result.verdict_reason || "",
    strengths: result.strengths || [],
    suggestions: (result.suggestions || []).slice(0, 3),
    taiwan_angle_note: result.taiwan_angle_note || ""
  };
}
