# T07 交叉審核 Prompt

請對照原始資料審核生成文章，回傳 JSON。

## 檢查項目
1. 數字失配（numeric_mismatch）
2. 推論超界（unsupported_claims）
3. 引用缺失（citation_missing）

## 回傳格式
```json
{
  "numeric_mismatch_count": 0,
  "unsupported_claims_count": 0,
  "citation_missing_count": 0,
  "findings": [
    {
      "type": "numeric_mismatch",
      "sentence": "...",
      "reason": "...",
      "source_url": "..."
    }
  ]
}
```

若任一 count > 0，視為 fail。
