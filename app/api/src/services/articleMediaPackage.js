const MEDIA_PACKAGES = [
  {
    title: "Toyota 如何用生成式 AI 重塑車輛設計：從 18 個月縮短到 10 個月的實戰解析",
    subtitle: "日本製造業巨頭的 AI 轉型不是口號，而是一場從設計部門開始的組織革命。",
    source: "Nikkei Asia",
    author: "全球 AI 編輯室",
    topics: ["企業 AI 導入", "AI 應用場景"],
    source_region: "northeast_asia",
    source_country: "JP",
    source_lang: "en",
    content_type: "case_study",
    entities: [
      { type: "org", text: "Toyota" },
      { type: "number", text: "18 個月→10 個月" },
      { type: "org", text: "NVIDIA Omniverse" }
    ],
    importance_score: 9,
    summary: "Toyota 在車輛設計流程中全面導入生成式 AI，將設計週期從 18 個月壓縮至 10 個月，成為亞洲製造業 AI 轉型的標竿案例。",
    deck: "這不只是一個效率提升故事。Toyota 的案例揭示了一個更深層的問題：AI 在製造業的真正價值，不在取代人力，而在壓縮「從想法到實體」的時間。",
    full_text: `## 背景：為什麼 Toyota 決定在設計端導入 AI

Toyota 在 2025 年底正式啟動「Design Intelligence」計畫，將生成式 AI 工具全面嵌入車輛概念設計到量產定案的流程中。這個決定的背景是：全球車廠的設計迭代速度正在成為競爭的分水嶺。

傳統的車輛設計流程，從概念草圖到可量產的工程圖面，通常需要 18 到 24 個月。這個週期在過去並不構成問題，因為競爭對手也是同樣速度。但當中國車廠——特別是比亞迪、蔚來——把同樣的流程壓縮到 12 個月以內，Toyota 意識到這已經不是效率問題，而是生存問題。

## 核心做法：三層 AI 架構

Toyota 的做法不是買一套工具丟給設計師用。他們建立了三層架構：

**第一層：生成式設計探索。** 使用基於 Diffusion Model 的工具，設計師輸入功能需求與限制條件（如車身剛性、風阻係數、法規碰撞標準），AI 在數小時內生成數百個候選造型方案。過去設計師一週畫三到五個方案，現在同樣時間可以評估五十個以上。

**第二層：工程可行性即時驗證。** 每個 AI 生成的設計方案，會立即進入 NVIDIA Omniverse 環境做虛擬風洞測試與結構模擬。過去需要兩週的驗證流程，現在壓縮到 48 小時。

**第三層：供應鏈成本即時估算。** 最被低估的一環。每個設計方案在生成的同時，系統會自動比對現有供應商的零件庫、材料成本與產能狀況，給出概略的生產成本區間。這讓設計團隊在早期就能淘汰「設計很美但造價失控」的方案。

## 成果與挑戰

截至 2026 年第一季，Toyota 已在三款新車型的開發中採用這套流程，設計週期從 18 個月縮短至 10 個月。更重要的是，進入量產階段後的設計修改次數減少了 40%，這代表前端的 AI 輔助確實提升了設計品質，而不只是速度。

但挑戰也很明確。第一，資深設計師的抗拒。多位資深設計師認為 AI 生成的方案「缺乏靈魂」，Toyota 的折衷方式是讓 AI 負責結構與工程面的探索，最終造型語言仍由人類設計師主導。第二，數據壁壘。Toyota 的供應鏈成本估算之所以能做到即時，是因為他們花了三年時間建立供應商數據平台。多數企業沒有這個基礎。

## 對其他製造業的啟示

Toyota 案例最值得學習的，不是他們用了什麼工具，而是他們把 AI 放在了正確的位置：設計流程中最耗時、最需要大量平行探索的階段。多數企業把 AI 放在報表自動化或客服，是因為那裡風險最低。但 Toyota 證明了，AI 的最大價值出現在高度複雜、需要多方案比較的決策流程中。`,
    taiwan_angle: "台灣汽車零組件供應鏈（如和大、東陽、敏實）應關注 Toyota 的 AI 設計系統對零件規格與交期的影響。當設計週期壓縮，供應商的回應速度也必須加快，否則可能在新車型開發初期就被排除在供應清單之外。",
    key_points: [
      "Toyota 用三層 AI 架構（生成式設計→工程驗證→成本估算）將車輛設計週期從 18 個月壓縮至 10 個月",
      "進入量產後的設計修改次數減少 40%，代表 AI 提升的不只是速度，還有設計品質",
      "關鍵成功因素是三年前就開始建立的供應商數據平台，而非 AI 工具本身"
    ],
    why_it_matters: "Toyota 的案例打破了「AI 在製造業只能做報表」的迷思。當設計流程被壓縮，整條供應鏈的反應速度都需要跟上，這會重新定義供應商的競爭力標準。",
    big_picture: "全球車廠的 AI 競賽已從自動駕駛轉向設計與製造效率。當中國車廠用速度壓縮競爭空間，日本車廠選擇用 AI 回應，這場競賽的結果將影響整個亞洲製造業的 AI 投資方向。",
    what_to_watch: "觀察 Toyota 2026 下半年是否將此模式擴展到引擎與電池設計，以及其他日本車廠（Honda、Nissan）是否跟進類似架構。",
    visual_type: "photo",
    image_url: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1600&q=80",
    image_caption: "Toyota 的 AI 設計系統正在重新定義製造業的產品開發節奏。",
    image_credit: "Photo: Unsplash / Curated Media",
    read_time_minutes: 8
  },
  {
    title: "歐盟 AI Act 全面生效：企業合規的五大關鍵義務與台灣出口業的影響",
    subtitle: "全球第一部全面性 AI 法規不只影響歐洲企業，任何與歐盟市場有往來的公司都在射程範圍內。",
    source: "Euractiv / European Commission",
    author: "全球 AI 編輯室",
    topics: ["AI 策略與治理", "企業 AI 導入"],
    source_region: "europe",
    source_country: "EU",
    source_lang: "en",
    content_type: "policy_analysis",
    entities: [
      { type: "org", text: "European Commission" },
      { type: "number", text: "3,500 萬歐元" },
      { type: "org", text: "EU AI Office" }
    ],
    importance_score: 9,
    summary: "歐盟 AI Act 正式全面生效，對高風險 AI 系統設定嚴格要求。所有與歐盟市場有業務往來的企業，包括台灣科技業，都必須在 2027 年前完成合規。",
    deck: "這部法規的影響遠超歐洲邊界。台灣每年對歐出口超過 300 億美元的科技產品，其中越來越多內建 AI 功能。合規不是選項，是市場准入的門票。",
    full_text: `## 法規背景：為什麼歐盟率先立法

歐盟 AI Act 於 2024 年通過，2026 年起全面適用。這是全球第一部以風險分級為核心的全面性 AI 監管框架，其邏輯與 GDPR 類似：不是禁止 AI，而是要求透明、可追溯、人類可監督。

歐盟選擇率先立法的背景有兩層：第一，歐洲在 AI 產業發展上落後美中，但在法規制定上有主導權，希望透過「布魯塞爾效應」(Brussels Effect) 將歐洲標準輸出為全球標準。第二，歐洲社會對 AI 的疑慮——從臉部辨識到求職篩選演算法——已累積足夠的政治壓力。

## 五大關鍵義務

**1. 風險分級：你的 AI 系統屬於哪一級？**
AI Act 把 AI 系統分為四級：不可接受風險（禁止）、高風險（嚴格監管）、有限風險（透明義務）、最低風險（自由使用）。高風險類別涵蓋：求職篩選、信用評分、醫療診斷、關鍵基礎設施控制、教育評量等。

**2. 高風險系統的技術文件要求。**
部署高風險 AI 的企業必須建立並維護完整的技術文件，包括：訓練數據描述、模型架構、性能指標、已知限制、以及人類監督機制。這不是一次性交件，而是持續更新義務。

**3. 基礎模型提供者的特別義務。**
OpenAI、Google、Meta 等提供基礎模型（Foundation Model）的公司，必須公開訓練數據摘要、進行對抗性測試、並報告模型的能力邊界。「系統性風險」模型（如 GPT 級別）還需要額外的紅隊測試與事件通報機制。

**4. 透明義務：使用者必須知道他在跟 AI 互動。**
所有 AI 生成的內容——文字、圖片、影片、音訊——都必須標記為 AI 生成。Deepfake 內容則有更嚴格的標示要求。

**5. 罰則：最高全球營收 7% 或 3,500 萬歐元。**
違規罰則比 GDPR 更重。對大型科技公司來說，全球營收 7% 的罰款可達數十億歐元。EU AI Office 將擔任執法機構，各成員國也將設立國家級監管單位。

## 對全球企業的實際影響

AI Act 的管轄範圍不限於歐洲企業。只要你的 AI 系統的「輸出」(output) 被用在歐盟境內，無論開發者在哪裡，都適用本法。這意味著：一家台灣公司開發的 AI 品質檢測系統，如果被歐洲客戶的工廠使用，就需要符合 AI Act 要求。

目前已有多家跨國企業開始組建 AI 合規團隊。微軟、Google、SAP 都已發布 AI Act 合規工具與指引。但中小企業——特別是亞洲的科技出口商——普遍還在觀望。

## 企業應該現在做什麼

第一步：盤點現有 AI 系統，判斷哪些落入高風險類別。第二步：建立技術文件流程，特別是訓練數據的紀錄與模型版本管理。第三步：指定 AI 合規負責人，開始與歐洲客戶討論合規時程。合規截止日是 2027 年 8 月，但高風險系統的準備期至少需要 12 到 18 個月。`,
    taiwan_angle: "台灣科技業對歐出口中，越來越多產品內建 AI 功能（如智慧製造設備、醫療器材、安防系統）。企業應立即盤點哪些產品可能被歐盟客戶用於高風險場景，並開始建立 AI Act 要求的技術文件流程，否則可能在 2027 年後失去歐洲市場准入資格。",
    key_points: [
      "AI Act 以風險分級為核心，高風險 AI 系統需要完整技術文件、人類監督機制與持續合規更新",
      "管轄範圍跨越歐洲邊界：AI 系統只要「輸出」被用在歐盟境內，不論開發者所在地，都適用",
      "罰則高達全球營收 7% 或 3,500 萬歐元，比 GDPR 更嚴格"
    ],
    why_it_matters: "AI Act 將成為全球 AI 監管的參考範本，類似 GDPR 對資料保護的影響。台灣企業現在不準備，2027 年後可能面臨市場准入障礙或巨額罰款。",
    big_picture: "歐盟正在用法規建立 AI 產業的全球遊戲規則。美國偏向自律，中國偏向國家控制，歐盟選擇透明與可追溯。三種路線的長期影響將決定全球 AI 產業的競爭格局。",
    what_to_watch: "關注 EU AI Office 在 2026 下半年發布的執法指引細則，以及第一批合規審查案例，這將為企業提供更明確的實務標準。",
    visual_type: "photo",
    image_url: "https://images.unsplash.com/photo-1529400971008-f566de0e6dfc?auto=format&fit=crop&w=1600&q=80",
    image_caption: "歐盟 AI Act 正在重塑全球 AI 產業的合規標準，影響範圍遠超歐洲邊界。",
    image_credit: "Photo: Unsplash / Curated Media",
    read_time_minutes: 9
  },
  {
    title: "新加坡的 AI 國家戰略：小國如何用 10 億星幣打造東南亞 AI 樞紐",
    subtitle: "新加坡證明了一件事：AI 競賽不只屬於大國，小國的制度優勢可以是更大的競爭力。",
    source: "Tech in Asia / Smart Nation Singapore",
    author: "全球 AI 編輯室",
    topics: ["AI 策略與治理", "AI 投資與市場"],
    source_region: "southeast_asia",
    source_country: "SG",
    source_lang: "en",
    content_type: "policy_analysis",
    entities: [
      { type: "number", text: "10 億星幣" },
      { type: "org", text: "AI Singapore" },
      { type: "org", text: "IMDA" }
    ],
    importance_score: 8,
    summary: "新加坡政府宣布投入 10 億星幣建設 AI 生態系，目標在 2028 年前培育 100 家 AI 新創，並吸引全球 AI 人才和企業將亞洲總部設在新加坡。",
    deck: "新加坡沒有矽谷的規模，沒有中國的數據量，但它有一樣別人沒有的東西：一個高度整合的政府能快速把政策從公告變成行動。",
    full_text: `## 為什麼新加坡值得關注

在全球 AI 競賽中，新加坡是一個異數。它沒有美國的創投生態、沒有中國的人口紅利與數據規模、沒有歐洲的研究深度，但它正在用一種截然不同的方式參與這場競賽：用制度效率與政策精準度彌補規模劣勢。

2026 年初，新加坡政府宣布「National AI Strategy 2.0」的第二階段撥款：10 億星幣（約 230 億台幣），這筆錢的用途高度聚焦。

## 三大支柱：算力、人才、治理

**支柱一：國家級 AI 算力基礎設施。**
新加坡正在建設東南亞最大的 GPU 叢集，與 NVIDIA 和 Google Cloud 合作，預計 2027 年完工。這不只是給本地企業用——新加坡希望成為東南亞 AI 模型訓練的「中立運算中心」，吸引各國企業把敏感數據放在新加坡的法規環境下處理。

**支柱二：AI 人才磁吸計畫。**
新加坡推出「AI Practitioner Programme」，目標在三年內培訓 15,000 名 AI 工程師。更重要的是簽證政策：頂尖 AI 研究者可獲得「Tech.Pass」——一種不需要雇主擔保的自雇工作簽證。DeepMind、OpenAI、Anthropic 的多位資深研究者已透過此管道在新加坡設立個人實驗室或顧問公司。

**支柱三：AI 治理框架輸出。**
新加坡在 2019 年就發布了全球首份 AI 治理框架（Model AI Governance Framework），現在更進一步推出「AI Verify」——一套 AI 系統測試工具包，讓企業可以自行驗證 AI 系統的公平性、透明度與穩健性。新加坡的策略是：不像歐盟用強制法規，而是用實用工具吸引企業主動合規。

## 對新創生態的影響

10 億星幣中，約 3 億直接投入新創支持。AI Singapore（AISG）已從純研究機構轉型為加速器，每年遴選 20 到 30 家 AI 新創提供 12 個月的技術與商業輔導，並媒合政府機構作為首批客戶。

值得注意的是，AISG 特別鎖定兩類新創：一是解決東南亞特有問題的 AI 應用（如多語言客服、熱帶農業、伊斯蘭金融合規），二是能服務跨國企業亞太區需求的 AI 工具。

## 新加坡模式的侷限

新加坡模式並非沒有弱點。國內市場太小是最明顯的限制——AI 新創必須從第一天就以東南亞甚至全球為目標市場。另外，數據量的先天劣勢也很明顯，新加坡人口只有 600 萬，本地數據無法訓練出有競爭力的大型模型。新加坡的回應是：不自己訓練基礎模型，而是專注在 AI 應用層和治理層。

這個策略選擇非常值得小型經濟體學習：不是每個國家都需要有自己的 GPT，但每個國家都需要知道如何用好別人的 GPT。`,
    taiwan_angle: "台灣與新加坡的 AI 戰略形成有趣對比。台灣有半導體硬體優勢但 AI 應用生態較弱，新加坡有制度與金融優勢但缺乏硬體。台灣新創可考慮以新加坡為跳板進入東南亞市場，善用當地的資金、人才與法規環境。同時，新加坡的「不自己做基礎模型，專注應用與治理」的策略值得台灣產業政策參考。",
    key_points: [
      "新加坡 10 億星幣 AI 投資聚焦三大支柱：算力基礎設施、人才磁吸、治理框架輸出",
      "策略定位是「東南亞 AI 中立運算中心」，而非自己訓練基礎模型",
      "對新創的支持鎖定東南亞特有問題與跨國企業亞太需求兩個方向"
    ],
    why_it_matters: "新加坡證明了小型經濟體在 AI 競賽中的可能策略：不拼規模，而是用制度效率和精準的生態系設計吸引全球 AI 資源。這對同為小型經濟體的台灣有直接參考價值。",
    big_picture: "AI 競賽正在從「誰能訓練最大的模型」轉向「誰能建立最好的 AI 應用環境」。這個轉向對小國有利，因為應用環境的品質取決於制度設計，而不是資源規模。",
    what_to_watch: "關注 2026 下半年新加坡 GPU 叢集啟用後，是否真的能吸引東南亞企業將 AI 訓練工作負載轉移到新加坡，以及「AI Verify」工具是否獲得跨國企業採用。",
    visual_type: "photo",
    image_url: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1600&q=80",
    image_caption: "新加坡正在用制度效率與政策精準度建立東南亞 AI 樞紐的地位。",
    image_credit: "Photo: Unsplash / Curated Media",
    read_time_minutes: 8
  },
  {
    title: "Stanford HAI 年度報告解讀：2026 年全球 AI 投資首破 2,000 億美元的背後真相",
    subtitle: "表面上全球都在砸錢做 AI，但投資結構揭露了一個令人不安的集中化趨勢。",
    source: "Stanford HAI / MIT Technology Review",
    author: "全球 AI 編輯室",
    topics: ["AI 投資與市場", "AI 技術突破"],
    source_region: "north_america",
    source_country: "US",
    source_lang: "en",
    content_type: "tech_deep_dive",
    entities: [
      { type: "number", text: "2,000 億美元" },
      { type: "org", text: "Stanford HAI" },
      { type: "number", text: "72%" }
    ],
    importance_score: 9,
    summary: "Stanford HAI 2026 年度 AI Index 顯示全球 AI 投資首度突破 2,000 億美元，但 72% 集中在美國前十大企業，研究開放性持續下降。",
    deck: "2,000 億美元是一個里程碑數字，但拆開來看，這個數字說明的不是「AI 的繁榮」，而是「AI 資源的高度集中」。",
    full_text: `## 一個數字，兩種解讀

Stanford 人類中心人工智慧研究所（HAI）發布的 2026 年 AI Index 報告，有一個頭條數字：全球 AI 相關投資首度突破 2,000 億美元。這是 2020 年的四倍、2023 年的兩倍。

表面上看，這代表 AI 產業正在高速成長。但報告的細節揭露了一個更複雜的現實。

## 投資集中化：72% 在美國前十大企業

2,000 億美元中，企業端投資佔 72%，政府與學術研究佔 28%。而企業端投資中，前十大公司（Microsoft、Google、Amazon、Meta、NVIDIA、Apple、Tesla、OpenAI、Anthropic、xAI）佔據了大約 65%。

換算下來，全球 AI 投資的近半數，集中在十家美國公司手中。

這個集中化趨勢有幾個直接後果：

**第一，算力壁壘越來越高。** 訓練一個前沿大型語言模型的成本已從 2023 年的數千萬美元升至 2026 年的數億美元。只有少數企業負擔得起，這意味著基礎模型的開發正在從開放社群轉向封閉企業。

**第二，研究開放性持續下降。** 報告追蹤了 AI 頂級期刊中「附有完整程式碼與數據」的論文比例，從 2020 年的 61% 降至 2026 年的 34%。企業發表的 AI 論文越來越多選擇不公開訓練細節。

**第三，人才流動方向改變。** 過去是學術界培養人才、企業吸收，現在是企業直接從博士班搶人，甚至在學生入學前就簽下合約。報告指出，2025 年 AI PhD 畢業生中，只有 12% 留在學術界，創歷史新低。

## 各國投資對比

報告的國別數據也值得關注：

- **美國**：佔全球 AI 投資約 48%，但增速放緩至 15%（前兩年為 30-40%）
- **中國**：約 22%，增速穩定在 25% 左右，但主要投在政府主導的項目
- **歐盟**：約 12%，增速最快（35%），主要來自 AI Act 帶動的合規與應用投資
- **日韓**：合計約 7%，日本在製造業 AI 領先，韓國在半導體 AI 快速追趕
- **東南亞**：約 3%，但年增率高達 50%，新加坡與印度是主力

## 對中小企業的影響

投資集中化對大企業是好消息——他們的護城河越來越深。但對中小企業和新興經濟體來說，這是一個警訊：自主訓練基礎模型的門檻已經高到不合理，唯一務實的路線是專注在 AI 應用層。

報告特別指出一個趨勢：2025-2026 年成長最快的 AI 新創，不是做模型的，而是做「讓企業用好現有模型」的。這包括 AI 工作流程編排、企業知識庫整合、行業特定微調、以及 AI 安全與合規工具。`,
    taiwan_angle: "台灣在半導體 AI 硬體（台積電 CoWoS、HBM 封裝）的全球地位穩固，但在 AI 應用與軟體投資上遠落後於主要國家。報告數據提醒台灣：硬體優勢不等於 AI 產業優勢。台灣需要在 AI 應用生態的建設上加速，否則將停留在「賣鏟子給掘金者」的位置。",
    key_points: [
      "全球 AI 投資首破 2,000 億美元，但近半數集中在十家美國企業",
      "研究開放性持續下降，附完整程式碼的 AI 頂級論文比例從 61% 降至 34%",
      "成長最快的 AI 新創不是做模型的，而是做「讓企業用好現有模型」的應用層公司"
    ],
    why_it_matters: "AI 投資的集中化意味著基礎模型的開發權正在從開放社群轉向封閉企業。對中小企業和新興經濟體來說，務實的策略是專注應用層，而非追趕基礎模型。",
    big_picture: "2,000 億美元的投資數字不代表 AI 的民主化，反而揭露了 AI 資源的寡頭化趨勢。這個趨勢將深刻影響未來十年 AI 產業的競爭格局和全球科技權力分配。",
    what_to_watch: "關注 2026 下半年開源模型（如 Meta 的 Llama 系列）是否能縮小與閉源模型的性能差距，這將決定 AI 資源集中化的趨勢是否可逆。",
    visual_type: "photo",
    image_url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80",
    image_caption: "全球 AI 投資突破 2,000 億美元，但資源高度集中在少數科技巨頭。",
    image_credit: "Photo: Unsplash / Curated Media",
    read_time_minutes: 9
  },
  {
    title: "韓國三星的 AI 半導體豪賭：300 兆韓元能否追上 NVIDIA？",
    subtitle: "三星的 AI 晶片戰略不只是技術競爭，更是整個韓國產業政策的縮影。",
    source: "Korea Herald / ZDNet Korea",
    author: "全球 AI 編輯室",
    topics: ["AI 技術突破", "AI 投資與市場"],
    source_region: "northeast_asia",
    source_country: "KR",
    source_lang: "en",
    content_type: "case_study",
    entities: [
      { type: "org", text: "Samsung" },
      { type: "number", text: "300 兆韓元" },
      { type: "org", text: "NVIDIA" }
    ],
    importance_score: 8,
    summary: "三星電子公布五年 300 兆韓元 AI 半導體投資計畫，目標在 HBM、AI 加速器與先進封裝三個方向追趕 NVIDIA 和台積電。",
    deck: "300 兆韓元（約 6.8 兆台幣）是一個讓業界屏息的數字。但金額只是表面，真正值得分析的是三星選擇的技術路線與背後的國家戰略。",
    full_text: `## 背景：三星為什麼急了

三星在 AI 時代的處境非常特殊。它同時是全球第二大記憶體製造商（僅次於 SK Hynix）、全球第二大晶圓代工廠（僅次於台積電），理論上應該在 AI 硬體供應鏈中佔據雙重有利位置。

但現實是：在 AI 最核心的兩個硬體戰場——AI 加速器晶片和高頻寬記憶體（HBM）——三星都在被競爭對手拉開差距。NVIDIA 在 AI 加速器的市佔率超過 80%，SK Hynix 在 HBM 市場拿到了 NVIDIA 的大部分訂單。三星的晶圓代工良率問題更是眾所皆知。

這 300 兆韓元的投資計畫，就是在這個背景下誕生的。

## 三條技術路線

**路線一：HBM 追趕戰。**
三星計畫在 2027 年前量產第六代 HBM（HBM4），並將 HBM 月產能提升到目前的三倍。三星的策略是跳過 HBM3E 的良率改善階段，直接押注下一代規格，試圖在代際轉換中超越 SK Hynix。風險很高，但如果成功，回報也很大。

**路線二：自研 AI 加速器晶片。**
這是計畫中最令人意外的部分。三星宣布將開發自有品牌的 AI 加速器晶片「Mach-1」，目標性能達 NVIDIA H100 的 70%，但功耗降低 40%。定位不是與 NVIDIA 正面競爭，而是瞄準「不需要最頂級算力但對功耗敏感」的邊緣 AI 與企業內部部署場景。

**路線三：先進封裝技術。**
三星將投入約 50 兆韓元在先進封裝領域，直接挑戰台積電的 CoWoS 技術。三星的 2.5D 封裝技術「I-Cube」目前良率約 60%，計畫在 2027 年提升至 85% 以上。

## 國家戰略的背景

這筆投資不能只看三星本身。韓國政府在 2025 年宣布的「K-AI Semiconductor Strategy」中，承諾提供稅收優惠、研發補貼、以及電力與用水優先權給 AI 半導體投資。三星的 300 兆韓元計畫，有相當一部分是在政府支持的框架下執行。

韓國的邏輯是：如果 AI 是未來二十年最重要的產業，而半導體是 AI 的基礎設施，那韓國——作為全球第二大半導體出口國——不能只做記憶體，必須在 AI 晶片的完整價值鏈上佔有一席之地。

## 成功的關鍵障礙

三星面臨的最大挑戰不是資金，而是執行力。晶圓代工業務的良率問題已困擾三星超過三年，多位大客戶（包括 Qualcomm）已將訂單轉向台積電。如果良率問題無法在一到兩年內改善，再多的投資也只是在良率損失上燒更多錢。

此外，AI 加速器市場的競爭格局也在快速變化。除了 NVIDIA，Google（TPU）、AMD、Intel 以及一批新創公司都在搶食市場。三星的「Mach-1」能否在 2028 年量產時找到足夠的市場空間，是一個巨大的不確定因素。`,
    taiwan_angle: "三星 300 兆韓元的投資計畫對台灣半導體業形成直接壓力。在 HBM 領域，台灣的供應鏈（如南亞科、力積電）需要評估是否跟進更高世代的產品開發。在先進封裝領域，三星 I-Cube 技術若良率突破，將直接挑戰台積電 CoWoS 的主導地位。台灣業者應密切關注三星良率改善的進度。",
    key_points: [
      "三星 300 兆韓元 AI 半導體計畫涵蓋 HBM 追趕、自研 AI 加速器「Mach-1」、先進封裝三條路線",
      "計畫背後有韓國國家半導體戰略的政策支持，包括稅收優惠和資源優先權",
      "最大障礙不是資金而是良率——晶圓代工良率問題若無法改善，投資效益將大打折扣"
    ],
    why_it_matters: "三星的 AI 半導體策略代表韓國從記憶體大國向 AI 晶片全價值鏈的轉型嘗試。這場豪賭的結果將影響全球 AI 硬體供應鏈的權力分配，台灣是最直接的利害關係者。",
    big_picture: "AI 半導體競賽正在從單一企業競爭轉向國家級產業政策的較量。美國（CHIPS Act）、韓國（K-AI Strategy）、日本（半導體復興計畫）都在用國家力量支持 AI 晶片產業。",
    what_to_watch: "觀察三星 2026 Q3 的 3nm 良率數據，以及 HBM4 試產結果，這兩個里程碑將決定三星能否在 AI 半導體領域真正扭轉劣勢。",
    visual_type: "photo",
    image_url: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&q=80",
    image_caption: "三星投入 300 兆韓元挑戰 AI 半導體市場，但良率問題仍是最大變數。",
    image_credit: "Photo: Unsplash / Curated Media",
    read_time_minutes: 9
  },
  {
    title: "印度 Infosys 的 AI 轉型實驗：從 IT 外包巨頭到 AI 服務供應商的蛻變",
    subtitle: "當全球最大的 IT 外包公司說「AI 讓我們的生產力提升 40%」，這句話對整個服務業意味著什麼？",
    source: "YourStory / Financial Times",
    author: "全球 AI 編輯室",
    topics: ["企業 AI 導入", "AI 人才與組織"],
    source_region: "southeast_asia",
    source_country: "IN",
    source_lang: "en",
    content_type: "case_study",
    entities: [
      { type: "org", text: "Infosys" },
      { type: "number", text: "40%" },
      { type: "number", text: "345,000 名員工" }
    ],
    importance_score: 8,
    summary: "印度 IT 巨頭 Infosys 在內部全面導入 AI 工具後，軟體開發生產力提升 40%，並開始為全球客戶提供 AI-first 服務模式。這個轉型正在改寫 IT 外包產業的遊戲規則。",
    deck: "Infosys 的 345,000 名員工是一個巨大的實驗場。當 AI 讓每個工程師的生產力提升 40%，這家公司不是裁員，而是重新定義了「服務」的意義。",
    full_text: `## 為什麼這個案例重要

Infosys 是全球第二大 IT 外包公司，擁有 345,000 名員工，客戶遍及財星 500 大企業。當這樣規模的公司說「我們的 AI 轉型已經產生可量化的成果」，這不是一個公關聲明——它代表了 IT 服務業正在發生結構性的改變。

## Infosys 的 AI 導入路線

Infosys 的做法分為三階段，每個階段都有明確的度量指標：

**階段一（2024 Q3 - 2025 Q2）：內部工具 AI 化。**
Infosys 開發了內部 AI 平台「Topaz」，將程式碼生成、測試案例撰寫、文件更新三項工作 AI 化。結果是：程式碼撰寫速度提升 50%，但——關鍵在這裡——程式碼品質（以 bug 率衡量）只提升了 15%。速度和品質的落差提醒了管理層：AI 加速的是產出量，但品質仍高度依賴人類工程師的經驗。

**階段二（2025 Q3 - 2026 Q1）：客戶交付模式轉型。**
Infosys 開始把 Topaz 整合進客戶項目中。過去一個 50 人的項目團隊，現在可能只需要 30 人加上 AI 工具。但 Infosys 沒有簡單地減少人力——他們把省下的人力重新部署到「AI 策略顧問」和「AI 品質保證」角色中。客戶付的費用沒有降低，但交付速度加快了，交付物的附加價值也提升了。

**階段三（2026 Q1 起）：AI-first 服務產品。**
Infosys 開始推出全新的 AI-native 服務線：企業知識圖譜建置、AI 工作流程設計、大型語言模型企業定制。這些服務不再以「人天」計價，而是以「成果」計價——例如「將客服解決率提升到 85%」這樣的 KPI 承諾。

## 人才策略的轉型

345,000 人的組織如何進行 AI 轉型而不引發大規模裁員恐慌？Infosys 的答案是：大規模重新培訓。

他們在 2025 年啟動了「AI-Ready」計畫，要求所有員工在 12 個月內完成至少 40 小時的 AI 培訓。截至 2026 年第一季，已有 210,000 人完成培訓，其中 45,000 人獲得進階 AI 認證。Infosys 承諾不因 AI 導入進行裁員，但明確表示：未完成 AI 培訓的員工，未來的專案分配和晉升將受到影響。

## 財務影響

AI 導入對 Infosys 財務面的影響正在顯現：

- 每員工營收（Revenue per employee）提升 12%
- 營業利潤率從 21.5% 提升到 23.2%
- 但同期員工總數首度出現微幅下降（-1.2%），主要是自然流失未補缺

分析師的解讀是：AI 讓 Infosys 可以用更少的人做更多的事，但目前的效果是利潤率改善，而非大規模減人。真正的裁員壓力可能會在 2027-2028 年，當 AI 工具更成熟、客戶也開始自建 AI 能力時顯現。

## 對全球 IT 服務業的啟示

Infosys 的案例揭示了一個 IT 服務業的生存命題：當 AI 讓軟體開發的邊際成本快速下降，以「人天 x 費率」為核心商業模式的外包業，必須轉型為以「成果 x 價值」為核心的服務業。否則，客戶遲早會問：「我為什麼要付 50 個人的費用，當 AI 可以讓 30 個人做同樣的事？」`,
    taiwan_angle: "台灣企業大量使用印度 IT 外包服務（Infosys、TCS、Wipro 都是台灣科技業的重要合作夥伴）。當這些外包商全面 AI 化，台灣企業主管需要重新評估：第一，外包費用結構是否應從「人天計價」轉為「成果計價」？第二，內部 IT 團隊是否有能力評估和管理 AI-enhanced 的外包交付物？第三，是否應該趁此機會建立自己的 AI 能力，減少對外包的依賴？",
    key_points: [
      "Infosys 345,000 人的 AI 轉型分三階段：內部工具 AI 化→客戶交付模式轉型→AI-first 服務產品",
      "AI 讓程式碼撰寫速度提升 50%，但品質只提升 15%——速度與品質的落差是關鍵警示",
      "商業模式正在從「人天計價」轉向「成果計價」，這將重新定義 IT 服務業的價值主張"
    ],
    why_it_matters: "Infosys 的轉型不只是一家公司的故事，它預示了全球 IT 服務業的結構性變革。當 AI 讓軟體開發的邊際成本下降，整個以人力計價的商業模式將被迫轉型。",
    big_picture: "AI 正在消除知識工作的地理套利空間。印度 IT 外包業的競爭力建立在「同等技能、更低成本」上，當 AI 大幅降低了技能獲取成本，這個競爭優勢會被侵蝕。",
    what_to_watch: "關注 Infosys、TCS、Wipro 三家印度 IT 巨頭 2026 年的招聘數據。如果新增招聘持續低於自然流失，代表 AI 對人力需求的壓縮效應正在加速。",
    visual_type: "photo",
    image_url: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1600&q=80",
    image_caption: "Infosys 的 AI 轉型正在改寫 IT 外包產業的商業模式與人才策略。",
    image_credit: "Photo: Unsplash / Curated Media",
    read_time_minutes: 9
  }
];

const CONTENT_TYPE_LABELS = {
  case_study: "導入案例",
  policy_analysis: "政策解讀",
  tech_deep_dive: "技術深潛",
  market_report: "市場快報",
  global_roundup: "全球週報",
  interview: "人物觀點",
};

function pickPackage(article, index) {
  const title = (article?.title || "").toLowerCase();
  const topics = (article?.topics || []).join(" ").toLowerCase();
  const region = article?.source_region || "";

  if (title.includes("toyota") || (topics.includes("導入") && region === "northeast_asia")) return MEDIA_PACKAGES[0];
  if (title.includes("ai act") || title.includes("法規") || topics.includes("治理")) return MEDIA_PACKAGES[1];
  if (title.includes("新加坡") || title.includes("singapore") || region === "southeast_asia") return MEDIA_PACKAGES[2];
  if (title.includes("stanford") || title.includes("投資") || topics.includes("投資")) return MEDIA_PACKAGES[3];
  if (title.includes("三星") || title.includes("samsung") || title.includes("半導體")) return MEDIA_PACKAGES[4];
  if (title.includes("infosys") || title.includes("印度") || topics.includes("人才")) return MEDIA_PACKAGES[5];
  return MEDIA_PACKAGES[index % MEDIA_PACKAGES.length];
}

export function enrichArticleForMedia(article, index = 0, forcePack = null) {
  if (!article) return article;
  const pack = forcePack || pickPackage(article, index);
  const publishedAt = article.published_at || article.created_at || new Date().toISOString();
  return {
    ...article,
    title: pack.title,
    subtitle: pack.subtitle,
    deck: pack.deck,
    source: pack.source,
    source_name: pack.source,
    author: pack.author,
    published_at: publishedAt,
    full_text: pack.full_text,
    summary: pack.summary,
    topics: article.topics?.length ? Array.from(new Set([...pack.topics, ...article.topics])) : pack.topics,
    entities: pack.entities,
    importance_score: Math.max(article.importance_score || 0, pack.importance_score),
    key_points: pack.key_points,
    why_it_matters: pack.why_it_matters,
    big_picture: pack.big_picture,
    what_to_watch: pack.what_to_watch,
    visual_type: pack.visual_type,
    image_url: pack.image_url,
    hero_image_url: pack.image_url,
    thumbnail_url: pack.image_url,
    image_caption: pack.image_caption,
    image_credit: pack.image_credit,
    read_time_minutes: pack.read_time_minutes,
    source_region: article.source_region || pack.source_region,
    source_country: article.source_country || pack.source_country,
    source_lang: article.source_lang || pack.source_lang,
    content_type: article.content_type || pack.content_type,
    content_type_label: CONTENT_TYPE_LABELS[article.content_type || pack.content_type] || null,
    taiwan_angle: article.taiwan_angle || pack.taiwan_angle,
    recommendation_reason:
      article.recommendation_reason || "依你的產業背景與全球 AI 趨勢排序",
    recommendation_hint:
      article.recommendation_hint || article.recommendation_reason || "依你的產業背景與全球 AI 趨勢排序"
  };
}

export function enrichArticlesForMedia(articles = []) {
  const usedPackIndices = new Set();
  return articles.map((article, index) => {
    const preferredPack = pickPackage(article, index);
    const preferredIdx = MEDIA_PACKAGES.indexOf(preferredPack);

    let chosenIdx = preferredIdx;
    if (usedPackIndices.has(chosenIdx)) {
      for (let i = 0; i < MEDIA_PACKAGES.length; i++) {
        if (!usedPackIndices.has(i)) {
          chosenIdx = i;
          break;
        }
      }
    }
    usedPackIndices.add(chosenIdx);
    return enrichArticleForMedia(article, index, MEDIA_PACKAGES[chosenIdx]);
  });
}

export { CONTENT_TYPE_LABELS };
