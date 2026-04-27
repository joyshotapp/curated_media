# Curated Media

> AI 驅動的台灣科技商業媒體平台。從 RSS 抓取全球來源 → AI 多關卡審查 → 總編輯核准 → 發布。

---

## 系統架構

```
RSS / 網頁來源
    ↓  ingest（抓取 + OG image）
    ↓  write-draft（AI 中文撰稿）
    ↓  fact-check（Gemini 事實核查）
    ↓  editorial-review（DeepSeek 品質審查）
    ↓  approve（總編輯核准）
    ↓  publish（前台發布）
```

### 技術棧

| 層 | 技術 |
|---|---|
| 前端 | Next.js 16 App Router + React 18 + Tailwind CSS |
| 後端 API | Express（Node 22，port 8787） |
| 資料庫 | PostgreSQL（Supabase 雲端 or 本地） |
| AI：撰稿 / 評分 | OpenAI gpt-5-mini / gpt-5-nano |
| AI：事實核查 | Google Gemini 2.5 Flash |
| AI：編輯品質審查 | DeepSeek V4 Pro（Thinking Mode，75折至 2026/05/05） |

---

## 目錄結構

```
app/
  api/          Express API server（port 8787）
    src/
      server.js           主要路由
      services/
        costTracker.js    LLM 費用追蹤（寫入 DB）
        editorialReviewer.js  DeepSeek 品質審查
        factChecker.js    Gemini 事實核查
        llmProvider.js    統一 LLM 呼叫層
        sourceAdapters.js 各來源抓取 + OG image 提取
        workflowGuards.js 核准/發布前置條件
    scripts/
      run-migrations.js   套用 DB migrations
    Dockerfile
    railway.json

  web/          Next.js 前端（port 3000）
    src/
      app/
        admin/            Admin 後台（受登入保護）
          login/          登入頁
        api/admin/auth/   登入驗證 API route
      middleware.js       Admin 路由保護
      components/admin/
        ArticleReviewModal.jsx  文章審稿彈窗
        AdminLayout.jsx         側邊欄導覽
    Dockerfile
    railway.json

infra/
  supabase/migrations/    DB schema（001–009）

scripts/
  backfill-images.mjs     回填文章 OG image
  seed-demo-data.mjs      一鍵填入 demo 資料
  test-pipeline.mjs       端對端 pipeline 測試

ops/
  env/.env.template       環境變數範本

docker-compose.prod.yml   本地 production 驗證用
```

---

## 快速啟動（本地開發）

### 1. 環境變數

```bash
# 唯一設定檔（project root）
cp ops/env/.env.template .env.local
# 填入：DATABASE_URL / OPENAI_API_KEY / GEMINI_API_KEY / DEEPSEEK_API_KEY
#       ADMIN_API_KEY / ADMIN_PASSWORD / ADMIN_SESSION_SECRET
```

> `.env.local` 同時供 API server 與 Web 服務讀取，無需另建 `app/web/.env`。

### 2. 套用 migrations

```bash
# 在 project root 執行（需先啟動 DB）
docker compose up -d db
node app/api/scripts/run-migrations.js
```

> Migration runner 自動追蹤已套用的檔案（`_migrations` 表），重複執行安全。

### 3. 啟動服務

```bash
# 後端 API（port 8787）
cd app/api
npm run dev

# 前端（port 3000，另開 terminal）
cd app/web
npm run dev
```

| 服務 | 網址 |
|------|------|
| 讀者端 | http://localhost:3000 |
| Admin 後台 | http://localhost:3000/admin（需登入） |
| API | http://localhost:8787 |

---

## Admin 登入

- **網址**：`http://localhost:3000/admin/login`
- **密碼**：`.env.local` 的 `ADMIN_PASSWORD`
- **API Key**：`.env.local` 的 `ADMIN_API_KEY`（`X-Admin-Key` header）
- **生產環境**：請務必設定強密碼與隨機 `ADMIN_SESSION_SECRET`

---

## AI Pipeline 說明

### LLM 模型配置（可透過 .env.local 調整）

| 任務 | 預設模型 | 備註 |
|------|---------|------|
| 主題提取 | gemini-2.5-flash-lite | |
| 評分 / 電子報 / 撰稿 | gpt-4.1-mini | `LLM_T06_GENERATE_MODEL` |
| 事實核查 | gemini-2.5-flash | |
| 編輯品質審查 | deepseek-v3 | |
| 文章 hero image 生成 | gemini-3.1-flash-image-preview | `LLM_IMAGE_MODEL` |

### 事實核查政策（8 層）

| 層 | 名稱 | 說明 |
|----|------|------|
| 1 | Source Accessibility | 原始來源 URL 可否存取 |
| 2 | Number Verification | 文章數字須在原始來源中驗證 |
| 3 | Quote Verification | 引用語意比對（LLM semantic，失敗 fallback word-frequency）|
| 4 | Source Quote Attribution | 建立引用來源對應索引 |
| 5 | LLM Cross-Check | 獨立 LLM（Gemini）驗證內容與來源一致性 |
| 6 | Plagiarism / 改寫度 | 6-gram 相似度 > 70% → 擋下（文章改寫不足）|
| 7 | Legal Sensitivity | DeepSeek 檢查誹謗/未核實犯罪/財務建議等 5 類法律風險 |
| 8 | Semantic Quote Check | Gemini 對每條引用做語意核實 |

**所有層結果均為硬擋（包含 warning）**：
- `fail` / `warning` / 任一核心細項不過 → 阻擋核准，必須修正後重新核查
- fact_check `pass` + plagiarism pass + legal pass + image_relevance pass → 才可進入 publish 流程

### 圖片來源
- Ingest 時**不抓 og:image / twitter:image**（第三方版權風險，Getty / AP 等）
- 所有文章 hero image 由 **Gemini Image API 自動生成** editorial 風格 16:9 圖片
- 生成後以 Gemini Vision 做 **相關性驗證**（`image_relevance.verdict`），儲存驗證結果
- 圖片存至 `uploads/images/{id}.png`，並更新 `hero_image_url` 與 `image_relevance` 欄位
- 也可用 `scripts/backfill-images.mjs` 批次回填舊文章

---

## 部署（Railway）

每個服務有獨立的 `Dockerfile` 與 `railway.json`：

```
app/api/railway.json    → API 服務（啟動前自動跑 migration）
app/web/railway.json    → Web 服務（Next.js standalone）
```

本地 Docker 驗證：

```bash
# 1. 啟動 DB 並套用 migrations
docker compose up -d db
node app/api/scripts/run-migrations.js

# 2. 啟動 API + Web
docker compose -f docker-compose.prod.yml up --build
```

> migrations 不在容器內執行，需在啟動前從 host 跑完。

### 必填環境變數（生產環境）

**API 服務**

```env
DATABASE_URL=
OPENAI_API_KEY=
GEMINI_API_KEY=
DEEPSEEK_API_KEY=
ADMIN_API_KEY=隨機長字串
WEB_ORIGIN=https://your-web.railway.app   # CORS 白名單（預設 localhost:3000）
```

**Web 服務**

```env
NEXT_PUBLIC_API_URL=/api
API_ORIGIN=https://your-api.railway.app
ADMIN_PASSWORD=強密碼
ADMIN_SESSION_SECRET=隨機長字串
```

---

## DB Migrations

權威來源：`infra/supabase/migrations/*.sql`

| 編號 | 內容 |
|------|------|
| 001 | 核心資料表（articles, newsletters, readers） |
| 002 | 工作流治理（ingest_runs, locks） |
| 003–008 | 媒體欄位、內容完整性、電子報工作流狀態 |
| 009 | `llm_cost_log`（LLM 呼叫成本持久化） |
| 010 | RLS（Row Level Security）敏感資料表防護 |
| 011 | 資料保留政策（pg_cron，Supabase 環境自動啟用） |
| 012 | `approval_notes`、`image_relevance` 欄位（編輯審核稽核軌跡）|

---

## 文件索引

| 文件 | 路徑 |
|------|------|
| 系統開發計畫 | `docs/01_planning/` |
| API 規格 | `docs/02_api/` |
| 內容來源清單 | `docs/02_sources/` |
| 虛擬編輯人設 | `docs/03_editor_profiles/` |
| 示範文章 | `docs/04_sample_articles/` |

---

## 待辦 / 已知限制

- [ ] Admin 目前使用簡單密碼驗證，生產環境建議換 Supabase Auth 或 SSO
- [ ] VentureBeat 等阻擋爬蟲的來源無法自動抓圖（用漸層 fallback）
- [ ] 電子報發送尚未整合真實 ESP（Resend / SendGrid）
- [ ] 讀者數據目前為 mock，需接通 analytics 服務
- [ ] `ADMIN_API_KEY` 為單一靜態 key；多人操作時建議換 token 輪換機制
