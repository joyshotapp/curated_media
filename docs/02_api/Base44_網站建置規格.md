# Curated Media — Base44 網站建置規格

> 用途：在 Base44 設計網站時的參考文件。
> 所有 API 呼叫先用 `http://localhost:8787` 作為 BASE_URL，
> 部署 Linode 後統一替換成正式 domain。

---

## 一、網站頁面清單

| 頁面 | 路徑 | 功能說明 |
|------|------|---------|
| 首頁 / 文章列表 | `/` | 顯示文章卡片列表，未登入看通用排序，登入後看個人化排序 |
| 文章詳情 | `/article/:id` | 顯示文章全文、推薦理由、原始來源連結 |
| 會員 Profile | `/profile` | 填寫職業/產業/興趣，儲存後影響推薦順序 |
| 電子報歷史 | `/newsletters` | 查看歷史電子報列表與內容 |

> **注意：** 儀表板（KPI、提案審批、電子報工作流程）是內部後台工具，不屬於公開網站，不在此建置範圍內。

---

## 二、各頁面 API 規格

---

### 頁面 1：首頁 / 文章列表

**API 呼叫**
```
GET http://localhost:8787/api/articles
GET http://localhost:8787/api/articles?userId={userId}   ← 登入後加此參數
```

**回傳資料結構**
```json
{
  "items": [
    {
      "id": "uuid",
      "title": "半導體擴產計畫引發供應鏈重組",
      "source": "RSS_NEWS",
      "source_type": "web",
      "url": "https://example.com/article/123",
      "topics": ["半導體", "供應鏈", "投資"],
      "importance_score": 8,
      "summary": "台積電宣布在日本新建晶圓廠，預計 2027 年投產...",
      "status": "ready",
      "trust_level": "high",
      "recommendation_reason": "與你關注的半導體產業高度相關"
    }
  ]
}
```

**UI 元件需求**
- 文章卡片：標題、摘要（前100字）、主題標籤（彩色 badge）、重要性分數、來源
- 重要性 ≥ 8 顯示「重點」標記
- 點擊卡片 → 跳到文章詳情頁
- 有 `recommendation_reason` 時顯示「💡 為什麼推薦給你」提示

---

### 頁面 2：文章詳情頁

**API 呼叫**
```
GET http://localhost:8787/api/articles/{id}
```

**回傳資料結構**
```json
{
  "id": "uuid",
  "title": "半導體擴產計畫引發供應鏈重組",
  "source": "RSS_NEWS",
  "url": "https://example.com/article/123",
  "topics": ["半導體", "供應鏈"],
  "importance_score": 8,
  "summary": "台積電宣布...",
  "full_text": "完整文章內容...",
  "trust_level": "high",
  "trust_score": 0.9,
  "recommendation_hint": "與你關注的半導體產業高度相關",
  "source_profile": {
    "name": "RSS_NEWS",
    "trust_level": "high",
    "description": "主流財經媒體"
  }
}
```

**行為追蹤 API**（用戶閱讀時自動呼叫）
```
POST http://localhost:8787/api/behaviors
Body: {
  "user_id": "{userId}",
  "article_id": "{articleId}",
  "action": "view",          ← view / click / save / skip
  "duration_seconds": 45
}
```

**UI 元件需求**
- 標題、全文顯示
- 「原始來源」外部連結按鈕
- 主題標籤列
- 信任等級指示器（high/medium/low）
- 「推薦理由」說明框
- 儲存 / 略過按鈕（觸發行為追蹤）

---

### 頁面 3：會員 Profile

**讀取 API**
```
GET http://localhost:8787/api/profile/{userId}
```

**回傳資料結構**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "profession": "產品經理",
  "industry": "科技業",
  "company_size": "51-200",
  "interests": ["AI", "供應鏈", "新創"],
  "expertise_level": "intermediate",
  "desired_action": "決策參考"
}
```

**儲存 API**
```
POST http://localhost:8787/api/profile/{userId}
Body: {
  "profession": "產品經理",
  "industry": "科技業",
  "company_size": "51-200",
  "interests": ["AI", "供應鏈"],
  "expertise_level": "intermediate",
  "desired_action": "決策參考"
}
```

**欄位選項**

| 欄位 | 可選值 |
|------|--------|
| `profession` | 自由填寫（例：CEO、產品經理、財務長、投資人） |
| `industry` | 科技業、製造業、金融業、零售業、醫療業、顧問業、其他 |
| `company_size` | 1-10、11-50、51-200、201-1000、1000+ |
| `expertise_level` | beginner（入門）、intermediate（中級）、expert（專家） |
| `desired_action` | 決策參考、市場研究、競爭情報、投資判斷、學習成長 |
| `interests` | 多選標籤，自由輸入 |

**UI 元件需求**
- 表單：各欄位對應輸入元件
- interests 使用 tag 輸入元件（可新增/刪除）
- 儲存後顯示成功提示
- 顯示「你的設定影響電子報個人化程度」說明文字

---

### 頁面 4：電子報歷史

**API 呼叫**
```
GET http://localhost:8787/api/newsletters
```

**回傳資料結構**
```json
{
  "items": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "content": "給產品經理的本期重點整理：...",
      "generated_at": "2026-04-25T08:00:00.000Z",
      "generated_by": "llm",
      "sent_at": "2026-04-25T09:00:00.000Z",
      "status": "sent",
      "open_rate": 0.75,
      "click_rate": 0.32
    }
  ]
}
```

**UI 元件需求**
- 列表卡片：寄送日期、狀態（已寄出/草稿/審核中）、開信率
- 點擊展開電子報內文
- 狀態 badge：`draft`=草稿灰、`review_passed`=待發送藍、`sent`=已寄出綠

---


## 三、Base44 建置提示（直接貼入 Base44）

```
建立一個「Curated Media」個人化策展媒體平台網站，繁體中文介面。包含四個頁面：

1. 首頁：文章卡片列表，每張卡片顯示標題、摘要、主題標籤（彩色 badge）、
   重要性分數（1-10）、推薦理由說明
2. 文章詳情頁：全文閱讀、來源連結按鈕、信任等級指示器、儲存/略過按鈕
3. 會員 Profile：表單填寫職業、產業、興趣標籤（多選輸入）、專業程度下拉選單
4. 電子報歷史：列表卡片顯示歷史電子報，點擊展開內文，狀態 badge 區分已寄出/草稿/審核中

主色調：深海軍藍 #1B3A5C + 琥珀橘 #E85D04，背景米白 #F8F9FA
風格：專業、簡潔、適合商務閱讀，非娛樂媒體
```

---

## 四、共用設計規範

### 品牌色彩建議
| 用途 | 色碼 |
|------|------|
| 主色（信任感/專業） | `#1B3A5C`（深海軍藍） |
| 強調色（行動） | `#E85D04`（琥珀橘） |
| 背景 | `#F8F9FA`（米白） |
| 文字主色 | `#1A1A2E` |
| 成功/已發送 | `#2D6A4F` |
| 警告/審核中 | `#F4A261` |

### 字型
- 標題：系統無襯線字體（Noto Sans TC 或 system-ui）
- 內文：16px、行高 1.75
- 重要資訊加粗（`font-weight: 600`）

### 共用元件
- **主題 badge**：圓角小標籤，背景 `#EEF2FF`，文字 `#3730A3`
- **重要性分數**：數字 + 顏色（≥8 紅、≥6 橘、其餘灰）
- **信任等級**：`high`=綠盾牌、`medium`=黃盾牌、`low`=灰盾牌
- **狀態 badge**：`sent`=綠、`draft`=灰、`review_passed`=藍、`failed`=紅

---

## 四、Base44 建置後整合步驟

當你從 Base44 匯出 HTML/CSS/JS 後，我會：

1. 把匯出檔案放到 `app/web/` 目錄
2. 將所有 `http://localhost:8787` 替換為可設定的 `API_BASE_URL` 變數
3. 加入 CORS 允許設定
4. 測試所有 API 呼叫是否正常

---

*此文件版本：2026/04/25*
