# T20 故障切手動 Runbook

## 30 分鐘內手動發報流程
1. 從 `articles` 選擇 3-5 篇可信來源內容。
2. 建立 `content_proposals`，人工標註來源與數據。
3. 使用 T06 prompt 手動生成草稿。
4. 跑 T07/T16/T16A 檢查腳本。
5. 填寫 T09 手動核查清單。
6. 用 Resend dashboard 或備援信箱手動發送。

## 備援準則
- 若 n8n 整體故障：完全手動流程
- 若 LLM 供應商故障：改用次要模型或 mock 產出 + 人工重寫
- 若 Resend 故障：改 SMTP 備援通道
