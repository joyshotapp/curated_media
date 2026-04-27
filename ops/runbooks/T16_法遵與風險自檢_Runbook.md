# T16 法遵與內容風險自檢 Runbook

## 發送前必檢
- 是否只使用白名單來源
- 是否每個數字都有來源 URL
- 是否出現原始資料未提及的推論
- 是否保留來源標註

## 自檢執行
```bash
node scripts/maintenance/compliance_gate.js tests/fixtures/generated_sample.txt
```

## 判定
- `gate_result=pass` 才能進入發送流程
- `gate_result=fail` 必須重寫並重跑 T07/T09
