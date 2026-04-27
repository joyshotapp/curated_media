# T07A 引用與數據提案 Prompt

請根據候選文章建立「生成前提案表」。

## 目標
為每一項主張提供可追溯來源、數據與風險等級，供人工審批。

## 輸出格式
```json
{
  "claims": [
    {
      "claim": "...",
      "source_url": "...",
      "supporting_numbers": [
        {"value":"12%","unit":"percent","time":"2026Q1"}
      ],
      "risk_level": "low"
    }
  ],
  "unsupported_claims_count": 0,
  "overall_risk_level": "low"
}
```

## 規則
1. 每條 claim 至少要有 1 個來源 URL。
2. 來源缺失時必須標記 unsupported。
3. 不得自行推估數字。
