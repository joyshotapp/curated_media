# 雲端切換指南（Phase B）

## 1. 環境切換
- `APP_MODE=cloud`
- `USE_MOCK_SERVICES=false`
- 填入 Supabase / Resend / Stripe / LLM 真實金鑰

## 2. 部署順序
1. 部署 API（含 webhook 路徑）
2. 匯入 n8n workflows 並綁定正式 credentials
3. 部署 Web 前端
4. 執行 smoke test（T03-T09）
5. 啟動用戶測試（T17）

## 3. 風險控制
- 首週保留 mock 備援分支
- 每日人工抽檢至少 3 封電子報
- Stripe 先 test mode，確認 webhook 正確後再 live mode
