# T07A 引用與數據提案 + 人工審批 Gate（n8n）

## 目標

在生成前，先產出「引用與數據提案表」，由人工批准後才可進入下一關。

## 觸發方式

- 手動觸發（MVP）
- 後續可改為每日排程 + 人工審批

## 輸入

- user_profile_id
- candidate_article_ids[]
- 每篇文章的 source_url、summary、entities、numbers（若無則先抽取）

## 輸出

- proposal_id
- 提案表（每篇文章）
  - 主張摘要
  - 引用來源 URL
  - 可用數據清單（數值/單位/時間）
  - 風險標記（低/中/高）
- approval_status: approved / rejected / needs_revision

## n8n 節點設計（建議）

1. Manual Trigger
2. Supabase: 讀取候選文章
3. Function: 正規化欄位（標題、來源、數字）
4. LLM（Claude Sonnet 4.6）: 產出提案表草稿
5. LLM（GPT-5.4）: 逐條檢查「是否有來源支持」
6. Function: 合併審核結果並計分
7. Supabase: 寫入 proposals 表
8. Email/Slack（Resend 或通知節點）: 發送人工審批連結
9. Wait for approval（Webhook 或狀態輪詢）
10. IF: approved 才進入下一流程；否則結束/退回

## 硬性規則（必須）

- 未批准不得進生成
- 提案表中每條主張至少 1 個來源 URL
- 未支持主張數 > 0 時，預設為 needs_revision

## 失敗處理

- LLM timeout: retry 2 次，仍失敗則標記 blocked
- Supabase 寫入失敗: 告警並停止流程

## 驗收標準（DoD）

- 每次生成前都有 proposal_id
- 有完整人工審批記錄（審批人、時間、結果）
- 未批准案例不會流向生成 workflow
