-- Media-grade seed articles. Safe to run after migration 003.

update public.articles
set
  subtitle = '兩組數字放在一起，說出了今年最值得把握的顧問機會。',
  deck = '對 AI 轉型顧問來說，真正的入口不是新的工具提案，而是幫客戶釐清上一次專案卡在哪個決策環節。',
  hero_image_url = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1600&q=80',
  thumbnail_url = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=900&q=80',
  image_url = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1600&q=80',
  image_caption = '關稅壓力與 AI 成效落差，正在迫使製造業重新檢視自動化投資的真正位置。',
  image_credit = 'Photo illustration: Unsplash / Curated Media',
  visual_type = 'photo-illustration',
  key_points = array[
    '台灣對等關稅落地至 15%，中小型製造業承受更直接的效率壓力。',
    '多數企業已有 AI 導入紀錄，卻仍未看見可辨識成果。',
    '顧問的切入點不在新工具，而在重新定義 AI 要進入哪個決策環節。'
  ],
  why_it_matters = '製造業客戶已不缺 AI 名詞與導入經驗，缺的是能把技術投資重新接回營運決策的人。',
  big_picture = '關稅讓成本壓力變成短期議題，AI 挫敗感讓老闆願意重新檢討過去投資。',
  what_to_watch = '接下來應觀察中小製造業是否把 AI 預算從邊緣流程轉向排程、採購、品管與交期承諾等核心決策。',
  read_time_minutes = 5,
  media_locked = true
where url = 'https://example.com/articles/chips-capex-up-12';
