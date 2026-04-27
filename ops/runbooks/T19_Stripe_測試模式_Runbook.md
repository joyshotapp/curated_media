# T19 Stripe 測試模式 Runbook

## 本機 API 端點
- `POST /api/stripe/mock-checkout`
- `POST /api/stripe/mock-webhook`

## 驗證步驟
1. 建立 mock checkout session（plan=monthly）。
2. 送入 `checkout.session.completed` webhook。
3. 確認訂閱狀態從 `created` 變 `active`。
4. 送入 `customer.subscription.deleted` webhook。
5. 確認狀態變為 `cancelled`。

## 雲端切換
- 將 mock 端點替換為 Stripe SDK + 簽章驗證 webhook。
- 使用 `STRIPE_SECRET_KEY` 與 `STRIPE_WEBHOOK_SECRET`。
