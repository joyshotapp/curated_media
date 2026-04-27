export const editors = [
  "陳良榕式","林洧楨式","日経式","橘川式","池上式","信報式","練式",
  "海峽時報式","學術轉譯式","朝鮮日報式","韓國經濟式","經濟學人式","FT式","彭博式"
];

export let articles = [
  {
    id: "a1",
    title: "Toyota 導入生成式 AI 加速車輛設計流程",
    source: "Nikkei Asia",
    source_type: "web",
    trust_level: "high",
    trust_score: 3,
    status: "ready",
    review_status: "approved",
    url: "https://asia.nikkei.com/articles/toyota-ai-vehicle-design",
    topics: ["企業 AI 導入", "AI 應用場景"],
    importance_score: 8,
    summary: "Toyota 宣布在車輛設計流程中全面導入生成式 AI，將設計週期從 18 個月縮短至 10 個月，成為日本製造業 AI 轉型的標竿案例。",
    full_text: "Toyota 宣布在車輛設計流程中全面導入生成式 AI，將設計週期從 18 個月縮短至 10 個月。該公司表示，AI 系統能在數小時內生成數百種車體結構方案，工程師再從中篩選最佳設計進行實體測試。Toyota 技術長 James Kuffner 指出，這不是取代工程師，而是讓他們能專注在更有創意的決策上。目前該系統已應用於 Lexus 電動車系列的初期設計階段。",
    original_content: "Toyota Motor Corp. announced a comprehensive deployment of generative AI in its vehicle design workflow, reducing design cycles from 18 months to 10 months. The system generates hundreds of body structure proposals within hours, allowing engineers to focus on creative decision-making. CTO James Kuffner stated this augments rather than replaces engineering talent. The system is currently being applied to the Lexus EV lineup's early design phase.",
    source_quotes: [
      { quote: "設計週期從 18 個月縮短至 10 個月", source_url: "https://asia.nikkei.com/articles/toyota-ai-vehicle-design", source_title: "Nikkei Asia 原文" },
      { quote: "AI 系統能在數小時內生成數百種車體結構方案", source_url: "https://asia.nikkei.com/articles/toyota-ai-vehicle-design", source_title: "Nikkei Asia 原文" }
    ],
    fact_check_result: { status: "pass", checked_at: "2026-04-20T10:00:00Z", checks: { numbers_verified: true, quotes_verified: true, source_accessible: true }, issues: [] },
    approved_by: "editor",
    approved_at: "2026-04-20T12:00:00Z",
    source_region: "northeast_asia",
    source_country: "JP",
    source_lang: "en",
    content_type: "case_study",
    taiwan_angle: "台灣汽車零組件供應鏈可關注 Toyota 的 AI 設計需求變化，及早調整產品規格與交期策略。"
  },
  {
    id: "a2",
    title: "歐盟 AI Act 正式生效：企業合規指南",
    source: "Euractiv",
    source_type: "web",
    trust_level: "high",
    trust_score: 3,
    status: "ready",
    review_status: "approved",
    url: "https://www.euractiv.com/articles/eu-ai-act-compliance",
    topics: ["AI 策略與治理", "企業 AI 導入"],
    importance_score: 9,
    summary: "歐盟 AI Act 正式生效，全球首部全面性 AI 監管法規將影響所有與歐盟市場有業務往來的企業。",
    full_text: "歐盟 AI Act 正式生效，成為全球首部全面性 AI 監管框架。該法案依風險等級將 AI 系統分為四類：不可接受風險（禁止）、高風險（嚴格監管）、有限風險（透明度義務）及最小風險（無額外要求）。企業必須在 2026 年 8 月前完成高風險 AI 系統的合規認證。違規罰款最高可達全球年營收的 7%。歐盟內部市場委員 Thierry Breton 表示，這項法規將為全球 AI 治理樹立標準。",
    original_content: "The EU AI Act has officially entered into force as the world's first comprehensive AI regulatory framework. It classifies AI systems into four risk categories: unacceptable (prohibited), high-risk (strict oversight), limited risk (transparency obligations), and minimal risk (no extra requirements). Businesses must complete compliance certification for high-risk AI systems by August 2026. Maximum penalties can reach 7% of global annual turnover. Internal Market Commissioner Thierry Breton stated this legislation will set the global standard for AI governance.",
    source_quotes: [
      { quote: "違規罰款最高可達全球年營收的 7%", source_url: "https://www.euractiv.com/articles/eu-ai-act-compliance", source_title: "Euractiv 原文" },
      { quote: "企業必須在 2026 年 8 月前完成高風險 AI 系統的合規認證", source_url: "https://www.euractiv.com/articles/eu-ai-act-compliance", source_title: "Euractiv 原文" }
    ],
    fact_check_result: { status: "pass", checked_at: "2026-04-19T08:00:00Z", checks: { numbers_verified: true, quotes_verified: true, source_accessible: true }, issues: [] },
    approved_by: "editor",
    approved_at: "2026-04-19T10:00:00Z",
    source_region: "europe",
    source_country: "EU",
    source_lang: "en",
    content_type: "policy_analysis",
    taiwan_angle: "台灣科技業出口歐洲的 AI 產品與服務需注意合規要求，特別是高風險 AI 系統分類。"
  },
  {
    id: "a3",
    title: "新加坡 AI 新創生態系爆發：政府注資 10 億星幣",
    source: "Tech in Asia",
    source_type: "web",
    trust_level: "high",
    trust_score: 3,
    status: "ready",
    review_status: "pending_review",
    url: "https://www.techinasia.com/articles/singapore-ai-startup-fund",
    topics: ["AI 投資與市場", "AI 策略與治理"],
    importance_score: 7,
    summary: "新加坡政府宣布投入 10 億星幣建設 AI 新創生態系，目標在 2028 年前培育 100 家 AI 新創。",
    full_text: "新加坡政府宣布投入 10 億星幣建設國家 AI 新創生態系，目標在 2028 年前培育 100 家具國際競爭力的 AI 新創公司。該計畫由新加坡經濟發展局（EDB）主導，將提供種子資金、技術基礎設施與國際市場通路支援。副總理王瑞杰在宣布時強調，AI 是新加坡下一階段經濟成長的核心引擎。",
    original_content: "Singapore's government announced a S$1 billion investment to build a national AI startup ecosystem, targeting 100 internationally competitive AI startups by 2028. The Economic Development Board (EDB) will lead the initiative, providing seed funding, technical infrastructure, and international market access support. Deputy Prime Minister Heng Swee Keat emphasized AI as the core engine for Singapore's next phase of economic growth.",
    source_quotes: [
      { quote: "投入 10 億星幣", source_url: "https://www.techinasia.com/articles/singapore-ai-startup-fund", source_title: "Tech in Asia 原文" },
      { quote: "2028 年前培育 100 家 AI 新創", source_url: "https://www.techinasia.com/articles/singapore-ai-startup-fund", source_title: "Tech in Asia 原文" }
    ],
    fact_check_result: null,
    approved_by: null,
    approved_at: null,
    source_region: "southeast_asia",
    source_country: "SG",
    source_lang: "en",
    content_type: "market_report",
    taiwan_angle: "台灣新創可考慮新加坡作為東南亞 AI 佈局的跳板，善用當地政策資源。"
  },
  {
    id: "a4",
    title: "Stanford HAI 年度報告：全球 AI 研究投資首度突破 2000 億美元",
    source: "Stanford HAI",
    source_type: "web",
    trust_level: "high",
    trust_score: 3,
    status: "ready",
    review_status: "approved",
    url: "https://hai.stanford.edu/articles/ai-index-2026",
    topics: ["AI 技術突破", "AI 投資與市場"],
    importance_score: 9,
    summary: "Stanford HAI 發布 2026 年 AI Index，全球 AI 研究投資首度突破 2000 億美元，企業端投資佔比升至 72%。",
    full_text: "Stanford 人類中心人工智慧研究所（HAI）發布年度 AI Index 報告，指出全球 AI 研究投資首度突破 2000 億美元，其中企業端投資佔比從前一年的 68% 升至 72%。報告特別指出，生成式 AI 領域吸引了超過 500 億美元的新投資，美國仍佔全球 AI 投資的 46%，但中國與歐盟的比重持續上升。報告同時警告，AI 人才短缺已成為限制發展的最大瓶頸。",
    original_content: "Stanford's Human-Centered Artificial Intelligence Institute (HAI) released its annual AI Index report, showing global AI research investment surpassing $200 billion for the first time. Corporate investment rose from 68% to 72% of total. The generative AI sector attracted over $50 billion in new investment. The US still accounts for 46% of global AI investment, though China and the EU shares continue to rise. The report warns that AI talent shortage has become the greatest bottleneck limiting development.",
    source_quotes: [
      { quote: "全球 AI 研究投資首度突破 2000 億美元", source_url: "https://hai.stanford.edu/articles/ai-index-2026", source_title: "Stanford HAI AI Index 2026" },
      { quote: "企業端投資佔比從前一年的 68% 升至 72%", source_url: "https://hai.stanford.edu/articles/ai-index-2026", source_title: "Stanford HAI AI Index 2026" },
      { quote: "生成式 AI 領域吸引了超過 500 億美元的新投資", source_url: "https://hai.stanford.edu/articles/ai-index-2026", source_title: "Stanford HAI AI Index 2026" }
    ],
    fact_check_result: { status: "pass", checked_at: "2026-04-21T09:00:00Z", checks: { numbers_verified: true, quotes_verified: true, source_accessible: true }, issues: [] },
    approved_by: "editor",
    approved_at: "2026-04-21T11:00:00Z",
    source_region: "north_america",
    source_country: "US",
    source_lang: "en",
    content_type: "tech_deep_dive",
    taiwan_angle: "報告顯示台灣在半導體 AI 專利數全球排名第四，但在 AI 應用端仍有大幅成長空間。"
  },
  {
    id: "a5",
    title: "韓國三星宣布 AI 半導體戰略：投資 300 兆韓元",
    source: "Korea Herald",
    source_type: "web",
    trust_level: "high",
    trust_score: 3,
    status: "ready",
    review_status: "draft",
    url: "https://www.koreaherald.com/articles/samsung-ai-chip-strategy",
    topics: ["AI 技術突破", "AI 投資與市場"],
    importance_score: 8,
    summary: "三星電子公布全新 AI 半導體戰略，計畫在未來五年投入 300 兆韓元，目標在 AI 晶片市場追趕 NVIDIA。",
    full_text: "三星電子宣布全新 AI 半導體五年戰略，計畫投入 300 兆韓元（約 2,200 億美元），目標在 2030 年前取得全球 AI 晶片市場 25% 的市佔率。該計畫涵蓋 HBM（高頻寬記憶體）產能擴充、自研 AI 加速器晶片開發，以及與 NVIDIA 和 AMD 的策略合作深化。三星半導體事業部總裁慶桂顯表示，AI 時代的記憶體需求正以每年 60% 的速度成長。",
    original_content: "Samsung Electronics unveiled a five-year AI semiconductor strategy with KRW 300 trillion (approximately $220 billion) in planned investment, targeting 25% global AI chip market share by 2030. The plan covers HBM capacity expansion, proprietary AI accelerator chip development, and deeper strategic partnerships with NVIDIA and AMD. Samsung Semiconductor CEO Kyung Kye-hyun stated memory demand in the AI era is growing at 60% annually.",
    source_quotes: [
      { quote: "投入 300 兆韓元（約 2,200 億美元）", source_url: "https://www.koreaherald.com/articles/samsung-ai-chip-strategy", source_title: "Korea Herald 原文" },
      { quote: "2030 年前取得全球 AI 晶片市場 25% 的市佔率", source_url: "https://www.koreaherald.com/articles/samsung-ai-chip-strategy", source_title: "Korea Herald 原文" }
    ],
    fact_check_result: null,
    approved_by: null,
    approved_at: null,
    source_region: "northeast_asia",
    source_country: "KR",
    source_lang: "en",
    content_type: "case_study",
    taiwan_angle: "三星大舉投資 AI 晶片將加劇與台積電的競爭，台灣半導體業應關注其先進封裝技術進展。"
  },
  {
    id: "a6",
    title: "印度 Infosys 用 AI 重塑 IT 外包：生產力提升 40%",
    source: "YourStory",
    source_type: "web",
    trust_level: "medium",
    trust_score: 2,
    status: "ready",
    review_status: "pending_review",
    url: "https://yourstory.com/articles/infosys-ai-outsourcing",
    topics: ["企業 AI 導入", "AI 人才與組織"],
    importance_score: 7,
    summary: "印度 IT 巨頭 Infosys 公布 AI 轉型成果，內部導入 AI 工具後軟體開發生產力提升 40%，並開始為客戶提供 AI-first 服務。",
    full_text: "Infosys 公布其大規模 AI 導入計畫的階段性成果。該公司在內部部署了名為 Infosys Topaz 的 AI 平台，覆蓋軟體開發、測試、文件撰寫等環節，使開發團隊的生產力提升 40%。CEO Salil Parekh 在財報電話會議中指出，AI 工具已為公司節省超過 2 億美元的營運成本。Infosys 同時宣布將為企業客戶推出「AI-first 服務」產品線，預計 2027 年貢獻營收佔比 30%。",
    original_content: "Infosys reported interim results from its large-scale AI adoption initiative. The company deployed its Infosys Topaz AI platform across software development, testing, and documentation workflows, achieving a 40% productivity improvement for development teams. CEO Salil Parekh noted during the earnings call that AI tools have saved the company over $200 million in operating costs. Infosys also announced an 'AI-first services' product line for enterprise clients, expected to contribute 30% of revenue by 2027.",
    source_quotes: [
      { quote: "生產力提升 40%", source_url: "https://yourstory.com/articles/infosys-ai-outsourcing", source_title: "YourStory 原文" },
      { quote: "AI 工具已為公司節省超過 2 億美元的營運成本", source_url: "https://yourstory.com/articles/infosys-ai-outsourcing", source_title: "YourStory 原文" }
    ],
    fact_check_result: null,
    approved_by: null,
    approved_at: null,
    source_region: "southeast_asia",
    source_country: "IN",
    source_lang: "en",
    content_type: "case_study",
    taiwan_angle: "台灣企業的海外 IT 合作夥伴正快速 AI 化，企業主管需重新評估外包策略與內部 AI 能力建設。"
  }
];

export const users = [
  {
    id: "u1",
    email: "demo.user@example.com",
    profession: "營運經理",
    industry: "製造業",
    company_size: "50-200",
    interests: ["企業 AI 導入", "AI 應用場景", "AI 策略與治理"],
    expertise_level: "intermediate",
    desired_action: "每週決策摘要"
  }
];

export const behaviors = [];
export const deliveryLogs = [];
export const feedbacks = [];
export const subscriptions = [];
export const ingestJobs = [];
export const proposals = [];
export const newsletters = [];
export const reviewLogs = [];
export const manualChecks = [];
export let appSettings = {};
