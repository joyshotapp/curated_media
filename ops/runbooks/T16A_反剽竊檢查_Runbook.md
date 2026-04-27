# T16A 反剽竊檢查 Runbook

## 檢查目標
- 比對生成內容與來源文本的 n-gram 相似度
- 超過門檻直接阻止發送

## 指令
```bash
node scripts/maintenance/plagiarism_gate.js tests/fixtures/generated_sample.txt tests/fixtures/source_sample.txt 0.35
```

## 規則
- `plagiarism_risk_score >= 35` 視為高風險
- gate fail 時輸出需重寫段落，重新走生成與審核
