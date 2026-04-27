# T16A 反剽竊與相似度檢查 Gate（n8n）

## 目標

在發送前攔截「過度接近原文」與「不可追溯數據」，降低剽竊與幻覺風險。

## 觸發方式

- 由生成完成後觸發（post-generation gate）

## 輸入

- generated_article_text
- source_materials[]（來源全文/摘要 + URL）
- citation_map（句子對應來源）

## 輸出

- plagiarism_risk_score（0-100）
- unsupported_claims_count
- numeric_mismatch_count
- gate_result: pass / fail

## n8n 節點設計（建議）

1. Trigger（接收生成結果）
2. Function: 句子切分與編號
3. Function: 抽取數字（%/金額/時間/數量）
4. Embedding（VoyageAI）: 生成向量
5. Vector Search（Pinecone）: 對比來源文本片段
6. Function: 計算最大相似度與高風險段落
7. LLM（Gemini 2.5 Pro）: 檢查未支持主張與引用合理性
8. Function: 彙整 gate 指標
9. IF: 符合門檻才 pass，否則 fail
10. Supabase: 寫入審核紀錄
11. 通知節點: fail 時通知人工修正

## 建議門檻（可調）

- 句子可追溯率 = 100%
- 數字可追溯率 = 100%
- unsupported_claims_count = 0
- numeric_mismatch_count = 0
- 高相似段落數 = 0（或 <= 1 且需人工覆核）

## Fail 行為

- 直接阻止發送
- 產出「需重寫段落清單」
- 回傳至生成流程進行 targeted rewrite

## 驗收標準（DoD）

- 每篇發送內容都有 gate_result
- fail 內容不會進入 Resend
- 能追蹤每個 fail 原因（相似度/數據/引用）
