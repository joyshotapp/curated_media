# T18 KPI 儀表板查詢（本機版）

## API 查詢
- `GET /api/kpi`

## 指標定義
- open_rate = 開信事件數 / sent_count
- click_rate = 點擊事件數 / sent_count
- save_count = 行為 `save` 的次數

## 每日檢查節奏
1. 上午 9:00 擷取前一日 KPI
2. 若開信率低於 45%，檢查主旨與發送時間
3. 若點擊率低於 12%，檢查 CTA 與摘要段落
