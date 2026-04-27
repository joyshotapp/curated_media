# T15 監控與告警 Runbook

## 監控對象
- RSS ingest 失敗率
- 生成流程 timeout
- 審核 gate fail 連續次數
- 發送失敗率

## 5 分鐘內通知策略
1. n8n IF 判斷 `status=failed` 或 timeout。
2. 觸發 `scripts/maintenance/alert_router.js`。
3. critical 事件送 email+slack，warning 送 email。

## 人工處置
1. 查 `ingest_runs` 或 `newsletter_reviews` 最近錯誤。
2. 若是外部 API 故障，切 `USE_MOCK_SERVICES=true` 保持流程可演練。
3. 記錄事件時間、影響範圍、回復時間。
